import type { IAutoMovieMotionHumanTimingExplicitSeconds } from "./IAutoMovieMotionHumanTimingExplicitSeconds";

/**
 * {@link IAutoMovieMotionHumanTimingExplicitSeconds} as saved before its `type`
 * tag.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanTimingSavedExplicitSeconds extends Omit<
  IAutoMovieMotionHumanTimingExplicitSeconds,
  "type"
> {
  /** Absent from a record saved before the tag. */
  type?: never;
}
