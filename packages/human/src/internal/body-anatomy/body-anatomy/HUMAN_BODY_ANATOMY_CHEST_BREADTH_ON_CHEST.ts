import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Chest breadth on chest circumference, mm; ANSUR 1988, R2 0.71 and 0.81. */
export const HUMAN_BODY_ANATOMY_CHEST_BREADTH_ON_CHEST: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 43.06, b: 0.2608 },
  { a: -8.67, b: 0.333 },
];
