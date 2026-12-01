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
   * The contact the performance committed.
   * Returns: The contact, or null when the weapon met nothing.
   */
  met(): IAutoMovieMotionWeaponContact | null;

  /*
   * Commit the weapon's contacts: the first is the stop.
   * Parameter found: The contacts the performance resolved.
   * Returns: The stop's film second, or null when the weapon met nothing.
   */
  stop(found: readonly IAutoMovieMotionWeaponContact[]): number | null;

  /*
   * Solve the ride on the committed stop, after the geometry is prepared.
   */
  prepare(): void;

  /*
   * A posture carried by the ride, or as given before it is solved.
   * Parameter posture: The strike's posture.
   * Parameter limb: The stopped limb.
   * Parameter seconds: Film seconds.
   * Returns: The posture.
   */
  carry(
    posture: IAutoMovieMotionHumanPosture,
    limb: AutoMovieHumanLimb,
    seconds: number,
  ): IAutoMovieMotionHumanPosture;
}
