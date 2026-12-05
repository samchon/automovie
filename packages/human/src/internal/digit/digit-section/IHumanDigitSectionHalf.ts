import type { IAutoMovieHumanSeamKnot } from "@automovie/interface";

/**
 * One half's curve.
 */
export interface IHumanDigitSectionHalf {
  /**
   * Jet at its own angle in `[0, pi]`; `sign` 1 palmar, -1 dorsal (both axes turned).
   */
  jet: (theta: number, sign: number) => IAutoMovieHumanSeamKnot.Jet;
}
