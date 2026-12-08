import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Femur biepicondylar breadth on knee girth, mm; Heinz et al. 2003, per side, R2 0.59 and 0.33. */
export const HUMAN_BODY_ANATOMY_KNEE_BREADTH_ON_KNEE: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 28.1, b: 0.177 },
  { a: 47.85, b: 0.1343 },
];
