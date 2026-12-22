import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * Acromial height on stature, mm; ANSUR II (Gordon et al. 2014,
 * NATICK/TR-15/007), R2 0.94 and 0.93.
 */
export const HUMAN_BODY_ANATOMY_ACROMIAL_HEIGHT_ON_STATURE: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: -96.9, b: 0.8793 },
  { a: -126.9, b: 0.8926 },
];
