import type { IAutoMovieMotionTrajectory } from "./IAutoMovieMotionTrajectory";

/** A trajectory planned. */
export interface IAutoMovieMotionTrajectorySuccess {
  /** The discriminator. */
  success: true;

  /** The plan. */
  plan: IAutoMovieMotionTrajectory.IPlan;
}
