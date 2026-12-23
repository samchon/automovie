import type { AutoMovieMotionHumanTimingPause } from "../../timing/AutoMovieMotionHumanTimingPause";
import type { IAutoMovieMotionHumanDressPartner } from "../everyday/IAutoMovieMotionHumanDressPartner";
import type { IAutoMovieMotionHumanBindPartnerLink } from "./IAutoMovieMotionHumanBindPartnerLink";
import type { IAutoMovieMotionHumanBindPartnerSavedRegion } from "./IAutoMovieMotionHumanBindPartnerSavedRegion";
import type { IAutoMovieMotionHumanBindPartnerSavedTarget } from "./IAutoMovieMotionHumanBindPartnerSavedTarget";

/**
 * Bind another performer with a held restraint: handcuffs closed on a wrist and
 * linked to the other wrist, a rope tied round the wrists or the ankles, a
 * wrist tied to a chair's back. The binder carries the restraint to the
 * partner's region as a dressing does, the restraint is worn there from the
 * arrival, and from then the bound parts keep the places they had, within the
 * link's slack, until a later grip takes the restraint off.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBindPartner extends Omit<
  IAutoMovieMotionHumanDressPartner,
  "hold"
> {
  /**
   * How long the hand stays at the region before letting go: a pause of the arm
   * phrase's visit; a beat when absent.
   */
  hold?: AutoMovieMotionHumanTimingPause;

  /** What the restraint binds the region to. */
  link: IAutoMovieMotionHumanBindPartner.ILink;
}

/** Companion types of {@link IAutoMovieMotionHumanBindPartner}. */
export namespace IAutoMovieMotionHumanBindPartner {
  /** The second end of the binding and its slack. */
  export type ILink =
    | IAutoMovieMotionHumanBindPartnerLink
    | IAutoMovieMotionHumanBindPartnerSavedRegion
    | IAutoMovieMotionHumanBindPartnerSavedTarget;

  /** The free length both binding variants share. */
  export interface ISlack {
    /**
     * The most the two ends may separate, metres: a chain's or a rope's free
     * length.
     *
     * @minimum 0
     */
    slack: number;
  }
}
