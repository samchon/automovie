import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Biacromial breadth on stature, mm; ANSUR 1988, R2 0.26 and 0.24. */
export const HUMAN_BODY_ANATOMY_BIACROMIAL_ON_STATURE: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 137.22, b: 0.1383 },
  { a: 167.13, b: 0.1309 },
];
