import { Metadata } from "next";
import Script from "next/script";
  import { Event, EVENT_TYPES } from "@/types/event";
import { getTranslations } from "next-intl/server";

import { getLocalizedPath } from "@/config/i18n/navigation";
import { events } from "@/base/data/dummy";

import EventsPageClient from "./events-page-client";

const SITE_URL = "https://reactkolkata.com";
const DEFAULT_EVENT_IMAGE = `${SITE_URL}/images/header.webp`;
const RASTER_IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|avif)(?:$|\?)/i;

function resolveEventImageUrl(image?: string): string {
  if (!image || !RASTER_IMAGE_EXT_RE.test(image)) {
    return DEFAULT_EVENT_IMAGE;
  }
  return image.startsWith("http")
    ? image
    : `${SITE_URL}${image.startsWith("/") ? image : `/${image}`}`;
}

function buildEventLocation(event: Event) {
  const placeLocation = {
    "@type": "Place",
    name: event.venue,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Kolkata",
      addressRegion: "West Bengal",
      addressCountry: "IN",
    },
  };

  const virtualLocation = {
    "@type": "VirtualLocation",
    url: event.registrationUrl || `${SITE_URL}/events`,
  };

  if (event.type === EVENT_TYPES.ONLINE) {
    return {
      eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
      location: virtualLocation,
    };
  }

  if (event.type === EVENT_TYPES.HYBRID) {
    return {
      eventAttendanceMode: "https://schema.org/MixedEventAttendanceMode",
      location: [placeLocation, virtualLocation],
    };
  }

  return {
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: placeLocation,
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Events" });

  const pageTitle = t("title");
  const pageDescription = t("description");

  return {
    title: pageTitle,
    description: pageDescription,
    alternates: {
      canonical: getLocalizedPath("/events", locale),
      languages: {
        en: "/events",
        bn: "/bn/events",
        hi: "/hi/events",
        es: "/es/events",
      },
    },
    openGraph: {
      title: pageTitle,
      description: pageDescription,
      url: getLocalizedPath("/events", locale),
      siteName: "React Kolkata",
      locale: locale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: pageDescription,
    },
  };
}

export default function EventsPage() {
  const eventSchemaGraph = {
    "@context": "https://schema.org",
    "@graph": events.map((event) => {
      const eventUrl = event.registrationUrl || `${SITE_URL}/events`;
      const { eventAttendanceMode, location } = buildEventLocation(event);

      return {
        "@type": "Event",
        name: event.title,
        description: event.description,
        url: eventUrl,
        startDate: event.startDateTime,
        endDate: event.endDateTime,
        eventAttendanceMode,
        eventStatus: "https://schema.org/EventScheduled",
        location,
        image: [resolveEventImageUrl(event.image)],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "INR",
          availability: "https://schema.org/InStock",
          url: eventUrl,
        },
        organizer: {
          "@type": "Organization",
          "@id": `${SITE_URL}/#organization`,
          name: "React Kolkata",
          url: SITE_URL,
        },
      };
    }),
  };

  return (
    <>
      <Script
        id="event-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchemaGraph) }}
      />
      <EventsPageClient events={events} />
    </>
  );
}
