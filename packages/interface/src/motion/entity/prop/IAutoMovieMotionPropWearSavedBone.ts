import type { IAutoMovieMotionPropWearBone } from "./IAutoMovieMotionPropWearBone";

/** {@link IAutoMovieMotionPropWearBone} as saved before its `type` tag. */
export interface IAutoMovieMotionPropWearSavedBone extends Omit<
  IAutoMovieMotionPropWearBone,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
