import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * Hip breadth (`HIP_BRTH`) on buttock circumference (`BUTTOCK_CIRC`), ANSUR
 * 1988: R2 0.84 and 0.81, residual SD 9.1 and 8.7 mm.
 */
export const HUMAN_BODY_BREADTHS_HIP_BREADTH_ON_HIP: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 13.45, b: 0.3406 },
  { a: 52.6, b: 0.294 },
];
