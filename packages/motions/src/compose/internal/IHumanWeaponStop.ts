import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionWeaponContact,
} from "@automovie/interface";

/*
 * A strike's stop and ride.
 */
export interface IHumanWeaponStop {
  /*
   * The contact the performance committed, or null when the weapon met nothing.
   */
  met: IAutoMovieMotionWeaponContact | null;

  /*
   * The stop's film time, seconds, or null when the weapon met nothing.
   */
  time: number | null;

  /*
   * A posture carried by the ride, or as given when the weapon met nothing.
   * Parameter posture: The strike's posture.
   * Parameter limb: The stopped limb.
   * Parameter t: The film time.
   * Returns: The posture.
   */
  carry: (
    posture: IAutoMovieMotionHumanPosture,
    limb: AutoMovieHumanLimb,
    t: number,
  ) => IAutoMovieMotionHumanPosture;
}
