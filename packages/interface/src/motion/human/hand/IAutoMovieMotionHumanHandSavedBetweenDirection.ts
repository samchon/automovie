import type { IAutoMovieMotionHumanHandBetweenDirection } from "./IAutoMovieMotionHumanHandBetweenDirection";

/**
 * {@link IAutoMovieMotionHumanHandBetweenDirection} as saved before its `type`
 * tag.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandSavedBetweenDirection extends Omit<
  IAutoMovieMotionHumanHandBetweenDirection,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
