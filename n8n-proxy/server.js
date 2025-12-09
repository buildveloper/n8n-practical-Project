require('dotenv').config();
const express = require('express');
const multer = require('multer');
const FormData = require('form-data');
const fetch = require('node-fetch');

const app = express();
const upload = multer(); // stores file in memory

// Serve your HTML form
app.use(express.static('public'));

// ──────────────────────────────
// YOUR N8N SETTINGS (change only if needed)
// ──────────────────────────────
const N8N_WEBHOOK_URL = 'https://yumdoge.app.n8n.cloud/webhook/5416fba0-4d14-46c2-9a24-5fedc4bc0dd6';
const N8N_TOKEN = process.env.N8N_TOKEN || 'a87f4cbfa8e7419c9d1d2a3fb0d064e1f9bd62b146fa0c3e78e5e0b22549c77f';

// ──────────────────────────────
// PROXY ENDPOINT – THIS ONE WORKS 100%
// ──────────────────────────────
app.post('/submit', upload.single('evidenceFile'), async (req, res) => {
    try {
        // Safety check
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // Build exact same FormData that the browser would send
        const form = new FormData();
        form.append('evidenceFile', req.file.buffer, {
            filename: req.file.originalname,
            contentType: req.file.mimetype,
            knownLength: req.file.size
        });
        form.append('case_id', req.body.case_id || '');

        // Send to n8n
        const n8nResponse = await fetch(N8N_WEBHOOK_URL, {
            method: 'POST',
            body: form,
            headers: {
                'X-Webhook-Token': N8N_TOKEN
                // DO NOT set Content-Type manually → FormData sets correct boundary
            }
        });

        const responseText = await n8nResponse.text();

        // LOG so you can see what’s happening
        console.log('→ File:', req.file.originalname, `(${req.file.size} bytes)`);
        console.log('→ n8n status:', n8nResponse.status);
        console.log('→ n8n says:', responseText || '(empty)');

        // Forward n8n's real answer back to browser
        res.status(n8nResponse.status).send(responseText || 'OK');

    } catch (error) {
        console.error('Proxy error:', error.message);
        res.status(500).json({ error: 'Server error', details: error.message });
    }
});

// ──────────────────────────────
// START SERVER
// ──────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`\nProxy server running → http://localhost:${PORT}`);
    console.log(`Open this page → http://localhost:${PORT}/submit.html\n`);
});