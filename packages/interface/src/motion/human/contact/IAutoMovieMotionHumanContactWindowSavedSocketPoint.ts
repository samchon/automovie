import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/**
 * A socket point saved as a bare vector before the `type` tag.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanContactWindowSavedSocketPoint extends IAutoMovieVector3 {
  /** Absent from a record saved before the tag. */
  type?: never;
  /** Absent from a bare point. */
  name?: never;
  /** Absent from a bare point. */
  point?: never;
}
