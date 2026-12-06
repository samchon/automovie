import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * A limb's contact window on film seconds.
 */
export interface IWindow {
  /** The limb. */
  limb: AutoMovieHumanLimb;

  /** Its displayed limb frame for a joint-only fade. */
  read: (pose: IAutoMoviePose) => IAutoMovieHumanLimbGoal;

  /** The window's first second. */
  start: number;

  /** Its last second. */
  end: number;
}
