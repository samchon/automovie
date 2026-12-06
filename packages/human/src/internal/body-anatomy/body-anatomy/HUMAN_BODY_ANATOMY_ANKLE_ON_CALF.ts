import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Minimum ankle circumference on calf circumference, mm; ANSUR 1988, R2 0.61 and 0.64. */
export const HUMAN_BODY_ANATOMY_ANKLE_ON_CALF: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 62.18, b: 0.4062 },
  { a: 66.38, b: 0.4108 },
];
