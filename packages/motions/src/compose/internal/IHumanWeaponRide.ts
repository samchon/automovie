import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * A built ride.
 */
export interface IHumanWeaponRide {
  /*
   * A posture with one limb's goal carried by the met segment.
   * Parameter posture: The law's posture at the second.
   * Parameter limb: The stopped limb.
   * Parameter seconds: Film seconds.
   * Returns: The posture, unchanged until two steps past the stop.
   */
  carry(
    posture: IAutoMovieMotionHumanPosture,
    limb: AutoMovieHumanLimb,
    seconds: number,
  ): IAutoMovieMotionHumanPosture;
}
