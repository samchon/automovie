import type { IAutoMovieMotionHumanHandExplicitDirection } from "./IAutoMovieMotionHumanHandExplicitDirection";

/**
 * {@link IAutoMovieMotionHumanHandExplicitDirection} as saved before its `type`
 * tag.
 */
export interface IAutoMovieMotionHumanHandSavedExplicitDirection extends Omit<
  IAutoMovieMotionHumanHandExplicitDirection,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
