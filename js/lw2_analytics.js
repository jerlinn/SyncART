(() => {
    'use strict';
    const storageKey = 'lunawake.analytics-disabled.v1';
    const measurementId = 'G-FTMLEPC0XV';
    const clarityId = 'yi1tshme1g';
    const production = ['hellolunawake.com', 'www.hellolunawake.com'].includes(location.hostname);
    const privacyControl = navigator.globalPrivacyControl === true;
    const attributionKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'ref'];

    function isDisabled() {
        try {
            const saved = localStorage.getItem(storageKey);
            if (saved !== null) return saved === 'true';
            const legacy = JSON.parse(localStorage.getItem('lunawake.analytics-consent.v1'));
            return legacy && legacy.value === 'denied';
        } catch (_) { return false; }
    }

    let disabled = isDisabled();
    let started = false;
    let gaLoaded = false;

    function clearCookies(names) {
        for (const name of names) {
            for (const domain of ['', location.hostname, 'hellolunawake.com']) {
                document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax' +
                    (domain ? '; Domain=' + domain : '');
            }
        }
    }

    function clearGaCookies() {
        const suffix = measurementId.replace(/^G-/, '');
        clearCookies(['_ga', '_ga_' + suffix]);
    }

    function gtag() {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push(arguments);
    }

    function setGaConsent(allowed) {
        window['ga-disable-' + measurementId] = !allowed;
        gtag('consent', 'update', {
            analytics_storage: allowed ? 'granted' : 'denied',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
        });
        if (!allowed) clearGaCookies();
    }

    function startGa() {
        if (!production || disabled || privacyControl) return;
        window['ga-disable-' + measurementId] = false;
        if (gaLoaded) {
            setGaConsent(true);
            return;
        }
        gaLoaded = true;
        window.dataLayer = window.dataLayer || [];
        gtag('consent', 'default', {
            analytics_storage: 'granted',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
        });
        gtag('js', new Date());
        gtag('config', measurementId, {
            cookie_domain: 'hellolunawake.com',
            cookie_flags: 'SameSite=Lax;Secure',
            allow_google_signals: false,
            allow_ad_personalization_signals: false,
        });
        const script = document.createElement('script');
        script.id = 'lw2-ga4';
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
        document.head.appendChild(script);
    }

    function startAnalytics() {
        if (!production || disabled || privacyControl || started) return;
        started = true;
        startGa();
        if (document.getElementById('lw2-clarity')) {
            window.clarity('start');
            window.clarity('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' });
            return;
        }
        window.clarity = window.clarity || function () {
            (window.clarity.q = window.clarity.q || []).push(arguments);
        };
        window.clarity('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' });
        const script = document.createElement('script');
        script.id = 'lw2-clarity';
        script.async = true;
        script.src = 'https://www.clarity.ms/tag/' + clarityId;
        script.onload = () => { if (disabled) window.clarity('stop'); };
        document.head.appendChild(script);
    }

    function appendAttribution(anchor) {
        if (!location.search) return anchor.href;
        try {
            const target = new URL(anchor.href);
            if (target.hostname !== 'reserve.hellolunawake.com') return anchor.href;
            const incoming = new URLSearchParams(location.search);
            let changed = false;
            for (const key of attributionKeys) {
                const value = incoming.get(key);
                if (value && !target.searchParams.has(key)) {
                    target.searchParams.set(key, value);
                    changed = true;
                }
            }
            if (changed) anchor.href = target.href;
            return target.href;
        } catch (_) {
            return anchor.href;
        }
    }

    document.addEventListener('click', (event) => {
        const anchor = event.target.closest('a[href*="reserve.hellolunawake.com"]');
        if (!anchor) return;
        const destination = appendAttribution(anchor);
        if (!production || disabled || privacyControl || !gaLoaded) return;
        const label = (anchor.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        const section = anchor.closest('section, header, footer, div[id]');
        gtag('event', 'reserve_click', {
            send_to: measurementId,
            link_url: destination,
            cta_text: label,
            cta_location: (section && (section.id || section.tagName.toLowerCase())) || 'page',
            page_path: location.pathname,
            transport_type: 'beacon',
        });
    }, true);

    const footer = document.querySelector('.lw2-footer-bottom');
    if (footer) {
        const control = document.createElement('button');
        control.type = 'button';
        control.className = 'lw2-analytics-control';
        const label = () => {
            control.textContent = privacyControl ? 'Analytics off (browser preference)' :
                (disabled ? 'Turn on analytics' : 'Turn off analytics');
        };
        control.disabled = privacyControl;
        label();
        control.addEventListener('click', () => {
            disabled = !disabled;
            try { localStorage.setItem(storageKey, String(disabled)); } catch (_) {}
            label();
            if (disabled && started) {
                if (window.clarity) window.clarity('stop');
                setGaConsent(false);
                started = false;
            } else if (!disabled) {
                startAnalytics();
            }
        });
        footer.appendChild(control);
    }

    if (production) {
        clearCookies(['_clck', '_clsk']);
        try { sessionStorage.removeItem('_cltk'); } catch (_) {}
        if (disabled || privacyControl) clearGaCookies();
    }
    window.addEventListener('storage', (event) => {
        if (event.key === storageKey || event.key === null) location.reload();
    });
    startAnalytics();
})();
