/**
 * How far a member may stand off the exact place of its layout, metres.
 *
 * Living things in a rank hold their line to a tolerance, and that tolerance is
 * what makes a unit read as many of them. The deviation is drawn from the seed
 * and the slot. Without it the places are exact.
 */
export interface IAutoMoviePopulationDressing {
  /**
   * Greatest deviation along the X axis of the frame.
   *
   * @minimum 0
   */
  x: number;

  /**
   * Greatest deviation along the Z axis of the frame.
   *
   * @minimum 0
   */
  z: number;
}
