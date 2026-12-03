import type { IAutoMovieMotionHumanHeldWorkTaken } from "./IAutoMovieMotionHumanHeldWorkTaken";

/** A take saved before the movement was tagged. */
export interface IAutoMovieMotionHumanHeldWorkSavedTaken extends Omit<
  IAutoMovieMotionHumanHeldWorkTaken,
  "type"
> {
  /** Absent from an untagged take. */
  type?: never;
}
