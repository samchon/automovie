import type { IAutoMovieMotionHumanHeldWorkDriven } from "./IAutoMovieMotionHumanHeldWorkDriven";

/** A drive saved before the movement was tagged. */
export interface IAutoMovieMotionHumanHeldWorkSavedDriven extends Omit<
  IAutoMovieMotionHumanHeldWorkDriven,
  "type"
> {
  /** Absent from an untagged drive. */
  type?: never;
}
