import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Suprasternale height on stature, mm; ANSUR 1988, R2 0.97 and 0.96. */
export const HUMAN_BODY_ANATOMY_SUPRASTERNALE_HEIGHT_ON_STATURE: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: -79.86, b: 0.8655 },
  { a: -89.26, b: 0.8701 },
];
