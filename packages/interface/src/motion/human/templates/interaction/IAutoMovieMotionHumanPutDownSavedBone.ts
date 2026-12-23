import type { IAutoMovieMotionHumanPutDownBone } from "./IAutoMovieMotionHumanPutDownBone";

/**
 * {@link IAutoMovieMotionHumanPutDownBone} as saved before its `type` tag.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPutDownSavedBone extends Omit<
  IAutoMovieMotionHumanPutDownBone,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
