import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { AutoMovieHumanoidRegion } from "../../../../skeleton/AutoMovieHumanoidRegion";
import type { AutoMovieMotionHumanTimingPause } from "../../timing/AutoMovieMotionHumanTimingPause";

/**
 * Put a held wearable on another performer: a ring onto a finger, a necklace at
 * the nape, a medal or a flower at the chest, a crown on the head. The dresser
 * carries the item in one hand to the partner's region, the item is worn on the
 * bone under that region from the arrival, and the hand lets go and returns.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanDressPartner {
  /** The held wearable's scene subject. */
  prop: string;

  /** The performer being dressed. */
  partner: string;

  /** The partner's region the item is worn on. */
  region: AutoMovieHumanoidRegion;

  /**
   * The dressing hand, which holds the item; the hand holding it as the act
   * starts, else the dominant hand, when absent.
   */
  side?: AutoMovieHumanSide;

  /**
   * The item's socket brought to the region. If omitted, the item meets the
   * contact at its origin and the arm fits its rotation.
   */
  point?: string;

  /**
   * How long the hand stays at the region before letting go: a pause of the arm
   * phrase's visit; a beat when absent.
   */
  hold?: AutoMovieMotionHumanTimingPause;
}
