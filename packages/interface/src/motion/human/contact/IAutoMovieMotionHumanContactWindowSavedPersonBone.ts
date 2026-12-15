import type { IAutoMovieMotionHumanContactWindowPersonBone } from "./IAutoMovieMotionHumanContactWindowPersonBone";

/**
 * {@link IAutoMovieMotionHumanContactWindowPersonBone} as saved before its
 * `type` tag.
 */
export interface IAutoMovieMotionHumanContactWindowSavedPersonBone extends Omit<
  IAutoMovieMotionHumanContactWindowPersonBone,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
