import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";

/** Catalogue nominal lane spans recorded in metres by kind and width label. */
export const GATE_PASSAGES = {
  turnstile: {
    "457": { figures: { passage: 0.457 } },
    "508": { figures: { passage: 0.508 } },
    "559": { figures: { passage: 0.559 } },
  },
  speedGate: {
    "615": { figures: { passage: 0.615 } },
    "915": { figures: { passage: 0.915 } },
  },
} satisfies Readonly<
  Record<
    AutoMovieArchetypeGate.Kind,
    Readonly<
      Record<string, IAutoMovieModelOption<AutoMovieArchetypeGate.Dimension>>
    >
  >
>;
