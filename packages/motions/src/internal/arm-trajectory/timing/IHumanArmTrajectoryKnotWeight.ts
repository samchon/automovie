/**
 * One knot value's weight in a grid instant's coordinates.
 */
export interface IHumanArmTrajectoryKnotWeight {
  /**
   * The knot.
   */
  knot: number;
  /**
   * Its position (0), velocity (1) or acceleration (2).
   */
  block: number;
  /**
   * The weight.
   */
  weight: number;
}
