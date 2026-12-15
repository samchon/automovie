import type { IAutoMovieMotionHumanHeldWorkPushed } from "./IAutoMovieMotionHumanHeldWorkPushed";

/** A push saved before the movement was tagged. */
export interface IAutoMovieMotionHumanHeldWorkSavedPushed extends Omit<
  IAutoMovieMotionHumanHeldWorkPushed,
  "type"
> {
  /** Absent from an untagged push. */
  type?: never;
}
