/**
 * The preceding knot and the interpolated position at a given time.
 */
export interface IHumanArmTrajectoryKnotPosition {
  /**
   * The preceding knot, or the endpoint outside the trajectory.
   */
  knot: number;
  /**
   * Each coordinate's position.
   */
  coordinates: number[];
}
