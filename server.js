const express = require('express');
const path = require('path');
const fs = require('fs');
const geoip = require('geoip-lite');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const dataFile = path.join(__dirname, 'visitors.json');

function getVisitors() {
  if (!fs.existsSync(dataFile)) return [];
  try { return JSON.parse(fs.readFileSync(dataFile, 'utf8')); }
  catch (e) { return []; }
}

function saveVisitor(data) {
  const visitors = getVisitors();
  visitors.push(data);
  fs.writeFileSync(dataFile, JSON.stringify(visitors, null, 2));
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/api/location', (req, res) => {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const cleanIp = ip.split(',')[0].trim().replace('::ffff:', '');
  const geo = geoip.lookup(cleanIp);

  const visitorData = {
    timestamp: new Date().toISOString(),
    ip: cleanIp,
    userAgent: req.headers['user-agent'],
    ipLocation: geo ? {
      country: geo.country,
      region: geo.region,
      city: geo.city,
      ll: geo.ll,
      timezone: geo.timezone
    } : null,
    gpsLocation: req.body.gps || null,
    language: req.headers['accept-language']
  };

  saveVisitor(visitorData);
  console.log('\n=== Yeni Ziyaretci ===');
  console.log('Vaxt:', visitorData.timestamp);
  console.log('IP:', cleanIp);
  if (geo) console.log('IP Yer:', `${geo.city}, ${geo.country}`);
  if (req.body.gps) {
    console.log('GPS:', `${req.body.gps.latitude}, ${req.body.gps.longitude}`);
    console.log('Deqiqlik:', Math.round(req.body.gps.accuracy), 'metr');
    console.log('Maps:', `https://www.google.com/maps?q=${req.body.gps.latitude},${req.body.gps.longitude}`);
  }
  console.log('=====================\n');

  res.json({ status: 'ok' });
});

app.get('/panel', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'panel.html'));
});

app.get('/api/visitors', (req, res) => {
  res.json(getVisitors());
});

app.delete('/api/visitors', (req, res) => {
  fs.writeFileSync(dataFile, '[]');
  res.json({ status: 'cleared' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server isleyir port: ${PORT}`);
});
