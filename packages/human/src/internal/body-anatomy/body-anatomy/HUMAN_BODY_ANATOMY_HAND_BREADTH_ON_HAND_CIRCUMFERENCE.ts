import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Hand breadth at metacarpale on hand circumference at metacarpale, mm; ANSUR 1988, R2 0.93 and 0.90. */
export const HUMAN_BODY_ANATOMY_HAND_BREADTH_ON_HAND_CIRCUMFERENCE: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: -0.11, b: 0.4272 },
  { a: 1.92, b: 0.414 },
];
