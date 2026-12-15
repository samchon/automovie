import type { IAutoMovieMotionHumanHeldWorkPlaced } from "./IAutoMovieMotionHumanHeldWorkPlaced";

/** A placement saved before the movement was tagged. */
export interface IAutoMovieMotionHumanHeldWorkSavedPlaced extends Omit<
  IAutoMovieMotionHumanHeldWorkPlaced,
  "type"
> {
  /** Absent from an untagged placement. */
  type?: never;
}
