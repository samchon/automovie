import type { IAutoMovieModelYieldSqueeze } from "@automovie/interface";

/** How what a body lies and sits on gives way. All loads and depths are chosen, since nobody pressed one of these things. */
export const GIVES = {
  /** A mattress of foam: a hip sinks by some centimetres. */
  mattress: { type: "squeeze", area: 0.1, readings: [{ load: 200, depth: 0.025 }, { load: 500, depth: 0.06 }], greatest: 0.12, source: "Chosen, not measured." },

  /** The thin pad of an upholstered seat. */
  seat: { type: "squeeze", area: 0.1, readings: [{ load: 200, depth: 0.01 }, { load: 500, depth: 0.022 }], greatest: 0.03, source: "Chosen, not measured." },

  /** A stuffed pillow, which a hand presses in already. */
  pillow: { type: "squeeze", area: 0.02, readings: [{ load: 10, depth: 0.02 }, { load: 50, depth: 0.05 }], greatest: 0.09, source: "Chosen, not measured." },
} as const satisfies Readonly<Record<string, IAutoMovieModelYieldSqueeze>>;
