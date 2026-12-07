import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * The navel section's depth (`WAIST_DEPTH-OMPHALION`) on its girth, ANSUR
 * 1988: R2 0.85 and 0.87, residual SD 9.7 and 9.1 mm; at the natural waist
 * as {@link WAIST_BREADTH_ON_WAIST}, 185.6 (17.5) and 220.0 (20.5) mm.
 */
export const HUMAN_BODY_BREADTHS_WAIST_DEPTH_ON_WAIST: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: -15.4, b: 0.277 },
  { a: -12.23, b: 0.2765 },
];
