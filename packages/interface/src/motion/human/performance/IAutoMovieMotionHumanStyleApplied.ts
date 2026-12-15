import type { IAutoMovieMotionHumanStyle } from "./IAutoMovieMotionHumanStyle";

/** The preference fills the action's own control. */
export interface IAutoMovieMotionHumanStyleApplied {
  /** Discriminant. */
  type: "applied";

  /** The preference. */
  preference: IAutoMovieMotionHumanStyle.Preference;
}
