import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanWardrobe } from "./IAutoMovieMotionHumanWardrobe";

/**
 * Thread or clear one sleeve, or move the zip, on one side.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanWardrobeSide {
  /** The mode. */
  kind: IAutoMovieMotionHumanWardrobe.Sided;

  /** The wearable prop's scene id. */
  prop: string;

  /** The arm in the sleeve, or the hand on the slider. */
  side: AutoMovieHumanSide;

  /**
   * Whether another performer holds the jacket open at this performer's
   * collar, as `coatPartner` does: the sleeve is threaded where that hold
   * puts the jacket. The jacket already worn when absent.
   */
  held?: boolean;
}
