import type { IAutoMovieMotionHumanStyle } from "./IAutoMovieMotionHumanStyle";

/**
 * The preference fills the action's own control.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanStyleApplied {
  /** Discriminant. */
  type: "applied";

  /** The preference. */
  preference: IAutoMovieMotionHumanStyle.Preference;
}
