import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Thumb breadth on hand breadth, mm; ANSUR 1988, R2 0.33 and 0.32. */
export const HUMAN_BODY_ANATOMY_THUMB_ON_HAND_BREADTH: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 5.39, b: 0.1923 },
  { a: 7.62, b: 0.1827 },
];
