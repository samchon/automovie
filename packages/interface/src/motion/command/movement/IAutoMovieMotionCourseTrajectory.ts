import type { IAutoMovieMotionTrajectory } from "../../trajectory/IAutoMovieMotionTrajectory";

/** A timed trajectory, banked into its curves. */
export interface IAutoMovieMotionCourseTrajectory {
  /** The trajectory. */
  readonly type: "trajectory";

  /** Route legs or positions at absolute film seconds. */
  readonly trajectory:
    | IAutoMovieMotionTrajectory.ITrajectory
    | IAutoMovieMotionTrajectory.ITimed;

  /** Greatest bank, degrees; unlimited when absent. */
  readonly bank?: number;
}
