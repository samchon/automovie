import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";

/** Each polearm kind's read models whole: the heads whose records state their weight. */
export const POLEARM_MODELS = {
  lance: { pattern1894: {} },
  spear: {
    met1989: { headLength: 0.54, headWidth: 0.048, headMass: 0.444 },
    walesIron: { headLength: 0.362, headWidth: 0.0333, headMass: 0.1417 },
  },
} satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypePolearm.Kind,
      Readonly<
        Record<
          string,
          Readonly<
            Partial<Record<AutoMovieArchetypePolearm.Dimension, number>>
          >
        >
      >
    >
  >
>;
