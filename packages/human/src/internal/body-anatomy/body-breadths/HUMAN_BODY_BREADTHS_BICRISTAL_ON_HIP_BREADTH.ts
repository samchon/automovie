import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * Bicristal breadth (`bicristalbreadth`) on hip breadth (`hipbreadth`),
 * ANSUR II, since ANSUR 1988 takes none: R2 0.49 and 0.51, residual SD 15.9
 * and 12.3 mm, the best of the Human's inputs (the buttock girth 0.45 and
 * 0.42, stature 0.15 and 0.26).
 */
export const HUMAN_BODY_BREADTHS_BICRISTAL_ON_HIP_BREADTH: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 67.19, b: 0.5825 },
  { a: 96.96, b: 0.5162 },
];
