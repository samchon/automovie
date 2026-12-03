import type { IAutoMovieMotionHumanTargetGridExplicit } from "./IAutoMovieMotionHumanTargetGridExplicit";

/**
 * {@link IAutoMovieMotionHumanTargetGridExplicit} as saved before its `type`
 * tag.
 */
export interface IAutoMovieMotionHumanTargetGridSavedExplicit extends Omit<
  IAutoMovieMotionHumanTargetGridExplicit,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
