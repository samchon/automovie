import type { AutoMovieArchetypeGate } from "../../architecture/building/AutoMovieArchetypeGate";

/** Catalogue nominal lane spans recorded in metres by kind and width label. */
export const GATE_PASSAGES: Readonly<
  Record<
    AutoMovieArchetypeGate.Kind,
    Readonly<
      Partial<
        Record<
          AutoMovieArchetypeGate.Passage,
          Readonly<Partial<Record<AutoMovieArchetypeGate.Dimension, number>>>
        >
      >
    >
  >
> = {
  turnstile: {
    "457": { passage: 0.457 },
    "508": { passage: 0.508 },
    "559": { passage: 0.559 },
  },
  speedGate: { "615": { passage: 0.615 }, "915": { passage: 0.915 } },
};
