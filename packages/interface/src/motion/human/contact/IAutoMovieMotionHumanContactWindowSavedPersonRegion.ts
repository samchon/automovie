import type { IAutoMovieMotionHumanContactWindowPersonRegion } from "./IAutoMovieMotionHumanContactWindowPersonRegion";

/**
 * {@link IAutoMovieMotionHumanContactWindowPersonRegion} as saved before its
 * `type` tag.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanContactWindowSavedPersonRegion extends Omit<
  IAutoMovieMotionHumanContactWindowPersonRegion,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
