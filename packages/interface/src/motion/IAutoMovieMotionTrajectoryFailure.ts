import type { IAutoMovieMotionTrajectory } from "./IAutoMovieMotionTrajectory";

/** A trajectory refused. */
export interface IAutoMovieMotionTrajectoryFailure {
  /** The discriminator. */
  success: false;

  /** The field at fault, such as `trajectory.legs[2].radius` or `samples[3]`. */
  axis: string;

  /** The value found there. */
  value: unknown;

  /** The values the field may take, or null when none can be stated. */
  feasible: IAutoMovieMotionTrajectory.IRange | null;

  /** Why the value is refused. */
  reason: string;

  /** What the author can change. */
  fix: string;
}
