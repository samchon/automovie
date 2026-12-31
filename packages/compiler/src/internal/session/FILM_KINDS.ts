import type { RegisteredKinds } from "./RegisteredKinds";

export const FILM_KINDS = {
  scene: { durability: 0, rows: { media: null } },
  shot: {
    durability: 0,
    rows: {
      subjects: { type: "region" },
      events: { type: "event" },
      editorialMarkers: null,
      flames: null,
      fonts: null,
    },
  },
  sequence: {
    durability: 0,
    rows: {
      entries: { type: ["play", "gap"] },
      layers: { type: "layer", rows: { clips: { type: "clip" } } },
    },
  },
} satisfies Partial<RegisteredKinds>;
