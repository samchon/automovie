import type { IAutoMovieMotionProfile } from "@automovie/interface";

/**
 * A closed-form profile over a window.
 */
export interface IHumanProfileSpan {
  /** The profile: damped, pendulum, braked or any other. */
  profile: IAutoMovieMotionProfile;

  /** The window's first second. */
  start: number;

  /** Its last. */
  end: number;

  /** The error the curve may have, in the profile's unit. */
  bound: number;
}
