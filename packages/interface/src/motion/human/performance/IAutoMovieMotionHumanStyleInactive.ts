import type { IAutoMovieMotionHumanStyle } from "./IAutoMovieMotionHumanStyle";

/**
 * The preference does not reach the action.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanStyleInactive {
  /** Discriminant. */
  type: "inactive";

  /** The preference. */
  preference: IAutoMovieMotionHumanStyle.Preference;

  /**
   * Why: the action sets the control itself, or its family has no such free
   * control.
   */
  reason: "explicit" | "unsupported";
}
