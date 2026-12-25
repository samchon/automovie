import type { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";

/** What holds a pell up where its author says nothing, metres; all estimates. */
export const PELL_REFERENCE = {
  stand: {
    footSpan: 0.9,
    footWidth: 0.09,
    footHeight: 0.045,
    braceHeight: 0.4,
    braceWidth: 0.045,
  },
  ground: { buried: 0.6 },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypePell.Footing,
    Readonly<Partial<Record<AutoMovieArchetypePell.Dimension, number>>>
  >
>;
