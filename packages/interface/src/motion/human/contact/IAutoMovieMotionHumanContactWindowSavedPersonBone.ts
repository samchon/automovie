import type { IAutoMovieMotionHumanContactWindowPersonBone } from "./IAutoMovieMotionHumanContactWindowPersonBone";

/**
 * {@link IAutoMovieMotionHumanContactWindowPersonBone} as saved before its
 * `type` tag.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanContactWindowSavedPersonBone extends Omit<
  IAutoMovieMotionHumanContactWindowPersonBone,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
