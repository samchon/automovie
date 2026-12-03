import type { IAutoMovieMotionHumanHandBetweenDirection } from "./IAutoMovieMotionHumanHandBetweenDirection";

/**
 * {@link IAutoMovieMotionHumanHandBetweenDirection} as saved before its `type`
 * tag.
 */
export interface IAutoMovieMotionHumanHandSavedBetweenDirection extends Omit<
  IAutoMovieMotionHumanHandBetweenDirection,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
