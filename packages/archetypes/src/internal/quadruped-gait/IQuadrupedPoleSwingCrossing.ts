/**
 * A point's horizontal distance to a pole's axis, and the axis's height at
 * its point nearest it.
 */
export interface IQuadrupedPoleSwingCrossing {
  /**
   * Horizontal distance, metres.
   */
  distance: number;

  /**
   * The pole axis's world height there, metres.
   */
  height: number;
}
