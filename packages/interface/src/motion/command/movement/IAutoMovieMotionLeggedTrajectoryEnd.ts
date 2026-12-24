/**
 * A span ending after the movement's trajectory. Refuse a missing trajectory.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionLeggedTrajectoryEnd {
  readonly type: "trajectoryEnd";
  /**
   * Additional seconds after the trajectory ends.
   *
   * @minimum 0
   */
  readonly wait: number;
}
