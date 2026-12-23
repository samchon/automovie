import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanWardrobe } from "./IAutoMovieMotionHumanWardrobe";

/**
 * Put footwear on or take it off one raised foot while seated.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanWardrobeFoot {
  /** The mode. */
  kind: IAutoMovieMotionHumanWardrobe.Footwear;

  /** The wearable prop's scene id. */
  prop: string;

  /** The foot. */
  side: AutoMovieHumanSide;

  /** The hand that takes the footwear; the other side's when absent. */
  hand?: AutoMovieHumanSide;
}
