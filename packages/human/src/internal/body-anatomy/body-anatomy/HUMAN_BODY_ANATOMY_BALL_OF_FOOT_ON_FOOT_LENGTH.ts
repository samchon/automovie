import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Ball-of-foot length on foot length, mm; ANSUR II, R2 0.88 and 0.86. */
export const HUMAN_BODY_ANATOMY_BALL_OF_FOOT_ON_FOOT_LENGTH: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 2.61, b: 0.7286 },
  { a: 0.46, b: 0.7393 },
];
