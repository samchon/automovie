import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Bimalleolar breadth on stature, mm; ANSUR 1988, R2 0.30 and 0.27. */
export const HUMAN_BODY_ANATOMY_BIMALLEOLAR_ON_STATURE: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 20.24, b: 0.0271 },
  { a: 19.45, b: 0.0304 },
];
