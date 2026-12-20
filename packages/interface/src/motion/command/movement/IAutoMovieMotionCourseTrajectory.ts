import type { IAutoMovieMotionTrajectory } from "../../trajectory/IAutoMovieMotionTrajectory";

/** A timed trajectory, banked into its curves. */
export interface IAutoMovieMotionCourseTrajectory {
  /** The trajectory. */
  readonly type: "trajectory";

  /** The authored trajectory. */
  readonly trajectory: IAutoMovieMotionTrajectory.ITrajectory;

  /** Greatest bank, degrees; unlimited when absent. */
  readonly bank?: number;
}
