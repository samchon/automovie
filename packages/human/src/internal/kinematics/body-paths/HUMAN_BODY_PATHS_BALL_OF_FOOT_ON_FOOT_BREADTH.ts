import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * Ball-of-foot circumference (`balloffootcircumference`) on the foot breadth
 * (`footbreadthhorizontal`), ANSUR II: R2 0.74 and 0.75, residual SD 6.0 and
 * 6.4 mm (on the foot length 0.37 and 0.36).
 */
export const HUMAN_BODY_PATHS_BALL_OF_FOOT_ON_FOOT_BREADTH: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 32.0, b: 2.1153 },
  { a: 33.53, b: 2.145 },
];
