import type { IAutoMovieMotionHumanStyle } from "./IAutoMovieMotionHumanStyle";

/** The preference does not reach the action. */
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
