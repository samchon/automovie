import type { IAutoMovieMotionHumanPutDownBone } from "./IAutoMovieMotionHumanPutDownBone";

/** {@link IAutoMovieMotionHumanPutDownBone} as saved before its `type` tag. */
export interface IAutoMovieMotionHumanPutDownSavedBone extends Omit<
  IAutoMovieMotionHumanPutDownBone,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
