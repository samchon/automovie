import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Bistyloid breadth on wrist girth, mm; Heinz et al. 2003, per side, R2 0.56 and 0.40. */
export const HUMAN_BODY_ANATOMY_WRIST_BREADTH_ON_WRIST: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 5.41, b: 0.2919 },
  { a: 18.2, b: 0.2213 },
];
