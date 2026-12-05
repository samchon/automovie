import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * Chest depth (`CHEST_DEPTH`) on chest circumference (`CHEST_CIRC`), ANSUR
 * 1988: R2 0.81 and 0.80, residual SD 9.2 and 9.6 mm.
 */
export const HUMAN_BODY_BREADTHS_CHEST_DEPTH_ON_CHEST: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: -31.82, b: 0.299 },
  { a: -32.32, b: 0.2779 },
];
