import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Heel breadth on foot breadth, mm; ANSUR 1988, R2 0.34 and 0.31. */
export const HUMAN_BODY_ANATOMY_HEEL_ON_FOOT_BREADTH: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 11.94, b: 0.5695 },
  { a: 14.59, b: 0.5521 },
];
