import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";

/**
 * The figures each landing mat layout fixes, by kind, the default first: the
 * pole vault's landing area "6 m by 6 m by 0.8 m behind the box, 8 m with the
 * front pads".
 */
export const LANDING_MAT_LAYOUTS: Readonly<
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
> = {
  poleVault: {
    "without front pads": { length: 6 },
    "with front pads": { length: 8 },
  },
};
