import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * Buttock depth (`BUTT_DEPTH`) on buttock circumference, ANSUR 1988: R2
 * 0.64 and 0.77, residual SD 12.6 and 10.0 mm.
 */
export const HUMAN_BODY_BREADTHS_BUTTOCK_DEPTH_ON_HIP: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: -42.22, b: 0.2785 },
  { a: -39.29, b: 0.2927 },
];
