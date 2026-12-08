import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * The navel section's breadth (`WAIST_BRTH_OMPHALION`) on its own girth
 * (`WAIST_CIRC-OMPHALION`), ANSUR 1988: R2 0.91 and 0.92, residual SD 8.4
 * and 8.0 mm. No survey takes a breadth at the natural waist, so the natural
 * waist's default is this line at the natural waist girth, the derivation
 * premised on the lumbar section keeping the navel section's law over the
 * 74 (SD 21) and 68 (18) mm between the two levels; evaluated at each
 * surveyed natural girth it gives 268.0 (20.6) and 302.1 (23.6) mm, and no
 * subject's natural girth falls outside the derived box.
 */
export const HUMAN_BODY_BREADTHS_WAIST_BREADTH_ON_WAIST: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 31.41, b: 0.3261 },
  { a: 34.5, b: 0.3186 },
];
