import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";

/**
 * What a landing mat measures where its author says nothing, metres, by kind: the
 * least the rules allow (`LANDING_MAT_HIGH_SOURCE`, `LANDING_MAT_POLE_SOURCE`).
 * A pole vault mat's length is its layout's (`LANDING_MAT_LAYOUTS`), and its
 * front pads make up the 2 m between the two. No source read says how far apart
 * the pads stand round the vaulting box, so that is authored.
 */
export const LANDING_MAT_REFERENCE = {
  highJump: { length: 4, width: 6, height: 0.7 },
  poleVault: { width: 6, height: 0.8, padLength: 2, boxGap: 0.9 },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeLandingMat.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeLandingMat.Dimension, number>>>
  >
>;
