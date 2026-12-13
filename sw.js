const CACHE = 'hab-op-v10';
const ARQUIVOS = ['./', './index.html', './manifest.json', './icon-180.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Rede primeiro (atualiza sozinho); cache só quando estiver offline.
// Arquivos do próprio site são sempre conferidos com o servidor (cache: 'no-cache'),
// para que uma versão nova apareça logo na primeira abertura.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const mesmoSite = new URL(e.request.url).origin === self.location.origin;
  const pedido = mesmoSite
    ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })
    : fetch(e.request);
  e.respondWith(
    pedido
      .then(resp => {
        if (resp.ok) {
          const copia = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, copia)).catch(() => {});
        }
        return resp;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
