
import type { IAutoMovieMotionHumanAquaticCrew } from "@automovie/interface";
import { aquaticCrewPrepareScull } from "../internal/aquatic-crew/aquaticCrewPrepareScull";

/** Contacts for the bow and stroke rowers of a double scull. */
export namespace AutoMovieMotionHumanAquaticCrew {
  /**
   * Bind both stations to one complete stroke of a placed vehicle plan.
   *
   * The vehicle certifies extraction for complete constant-speed strokes in
   * a level speed phase. The command checks limb reach at catch and extraction.
   * Each read places the named contacts through one articulated hull pose.
   * Blade immersion measures the tip against the supplied level water plane.
   *
   * Catch and finish are discrete landmarks of doubles coordination (Cuijpers
   * et al., doi:10.1111/sms.12800, corrected in doi:10.1111/sms.13507).
   *
   * @param props The hull plan, stroke, film placement, waterline and crew.
   * @returns The placed events and both stations' contact reader.
   * @throws {AutoMovieMotionHumanRefusal} For an uncertified stroke, absent
   * or shared site, shared occupant, invalid clock, or unreachable key.
   */
  export function prepareScull<Link extends string>(
    props: IAutoMovieMotionHumanAquaticCrew.IProps<Link>,
  ): IAutoMovieMotionHumanAquaticCrew.IPrepared {
    return aquaticCrewPrepareScull<Link>(props);
  }
}
