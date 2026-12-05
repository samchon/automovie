import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * Humerus biepicondylar breadth on the relaxed maximum forearm girth, mm;
 * Heinz et al. 2003, per side, R2 0.43 and 0.38.
 */
export const HUMAN_BODY_ANATOMY_ELBOW_BREADTH_ON_FOREARM: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 23.05, b: 0.1633 },
  { a: 29.23, b: 0.1525 },
];
