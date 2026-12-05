import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/** Gluteal furrow height on crotch height, mm; ANSUR 1988, R2 0.91 and 0.90. */
export const HUMAN_BODY_ANATOMY_GLUTEAL_FURROW_ON_CROTCH: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 25.72, b: 0.9316 },
  { a: 29.79, b: 0.9372 },
];
