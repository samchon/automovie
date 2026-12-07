import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * Instep length (`INSTEP_LNTH`) on the foot length (`FOOT_LNTH`), ANSUR
 * 1988, which ANSUR II does not take: R2 0.90 and 0.84, residual SD 3.0 and
 * 4.2 mm.
 */
export const HUMAN_BODY_PATHS_INSTEP_ON_FOOT_LENGTH: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: -2.44, b: 0.744 },
  { a: -1.65, b: 0.7329 },
];
