/** A span ending after the movement's trajectory. Refuse a missing trajectory. */
export interface IAutoMovieMotionLeggedTrajectoryEnd {
  readonly type: "trajectoryEnd";
  /**
   * Additional seconds after the trajectory ends.
   *
   * @minimum 0
   */
  readonly wait: number;
}
