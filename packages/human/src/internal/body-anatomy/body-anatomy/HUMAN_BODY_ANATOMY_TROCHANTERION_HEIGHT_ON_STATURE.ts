import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * Trochanterion height on stature, mm; ANSUR II (Gordon et al. 2014,
 * NATICK/TR-15/007), R2 0.74 and 0.72: the lower end of the span the natural
 * waist height is read on.
 */
export const HUMAN_BODY_ANATOMY_TROCHANTERION_HEIGHT_ON_STATURE: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: -126.9, b: 0.597 },
  { a: -169.9, b: 0.6098 },
];
