// Service Worker - Tarjimon PWA
const CACHE_NAME = 'tarjimon-v1.0.0';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// Install
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate - clean old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch strategy: Network first, fallback to cache
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // API calls — network only, no cache
  if (url.hostname === 'translate.googleapis.com' ||
      url.hostname === 'api.anthropic.com' ||
      url.pathname.includes('/translate')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Static assets — cache first
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return response;
      }).catch(() => {
        // Offline fallback
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});

// Background sync for offline translations
self.addEventListener('sync', event => {
  if (event.tag === 'sync-translations') {
    event.waitUntil(syncTranslations());
  }
});

async function syncTranslations() {
  // Sync saved translations when back online
  console.log('Tarjimon: Offline tarjimalar sinxronlanmoqda...');
}

// Push notifications
self.addEventListener('push', event => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || 'Tarjimon', {
      body: data.body || 'Tarjima tayyor!',
      icon: './manifest.json',
      badge: './manifest.json'
    })
  );
});