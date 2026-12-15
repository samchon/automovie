import type { IAutoMovieMotionPropWearTarget } from "./IAutoMovieMotionPropWearTarget";

/** {@link IAutoMovieMotionPropWearTarget} as saved before its `type` tag. */
export interface IAutoMovieMotionPropWearSavedTarget extends Omit<
  IAutoMovieMotionPropWearTarget,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
