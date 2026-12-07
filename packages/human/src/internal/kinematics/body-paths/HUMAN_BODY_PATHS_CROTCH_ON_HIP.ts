import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * Crotch length at omphalion (`crotchlengthomphalion`) on the buttock
 * circumference, ANSUR II: R2 0.41 and 0.51, residual SD 32.7 mm (on
 * stature 0.20 and 0.17).
 */
export const HUMAN_BODY_PATHS_CROTCH_ON_HIP: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 256.23, b: 0.357 },
  { a: 179.88, b: 0.434 },
];
