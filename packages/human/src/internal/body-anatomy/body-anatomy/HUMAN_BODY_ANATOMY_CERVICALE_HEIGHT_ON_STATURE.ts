import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Cervicale height on stature, mm; ANSUR II, R2 0.97 and 0.97. */
export const HUMAN_BODY_ANATOMY_CERVICALE_HEIGHT_ON_STATURE: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: -90.4, b: 0.9126 },
  { a: -78.1, b: 0.9084 },
];
