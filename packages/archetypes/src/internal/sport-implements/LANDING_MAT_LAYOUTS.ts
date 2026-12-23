import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";

/**
 * The least length each layout of a pole vault mat has, metres: the landing area
 * "6 m by 6 m by 0.8 m behind the box, 8 m with the front pads"
 * (`LANDING_MAT_POLE_SOURCE`).
 */
export const LANDING_MAT_LAYOUTS = {
  poleVault: {
    "without front pads": { length: 6 },
    "with front pads": { length: 8 },
  },
} as const satisfies Readonly<
  Partial<
    Record<
      AutoMovieArchetypeLandingMat.Kind,
      Readonly<
        Record<
          AutoMovieArchetypeLandingMat.Layout,
          Readonly<Partial<Record<AutoMovieArchetypeLandingMat.Dimension, number>>>
        >
      >
    >
  >
>;
