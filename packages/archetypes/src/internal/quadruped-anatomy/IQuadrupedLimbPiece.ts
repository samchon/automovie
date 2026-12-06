import type { IQuadrupedLimbRange } from "./IQuadrupedLimbRange";

/**
 * Fold-dependent lower-carriage vector in the second bar's neutral frame.
 */
export interface IQuadrupedLimbPiece extends IQuadrupedLimbRange {
  /**
   * Third-bar angle relative to the second, radians.
   */
  bend: number;

  /**
   * Resultant lower-carriage length, metres.
   */
  lower: number;

  /**
   * Resultant angle from the second bar, radians.
   */
  offset: number;
}
