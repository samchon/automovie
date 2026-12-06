/**
 * One limb's swivel, and forearm twist where every knot of its run gives one,
 * at a knot of the minimum-jerk path through its run of knots: the unwrapped
 * values and their velocities and accelerations.
 */
export interface ITrajectoryLimbSwivelKnotsRate {
  /**
   * The swivel, unwrapped along the run, then the twist where given, degrees.
   */
  values: readonly number[];

  /**
   * Their velocities, degrees per second.
   */
  velocities: readonly number[];

  /**
   * Their accelerations, degrees per second squared.
   */
  accelerations: readonly number[];
}
