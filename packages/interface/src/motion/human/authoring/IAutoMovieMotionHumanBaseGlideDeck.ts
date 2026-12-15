import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";

/**
 * A glide on a moving prop: a skateboard, surfboard, snowboard or water ski.
 * The prop's own motion carries the body.
 */
export interface IAutoMovieMotionHumanBaseGlideDeck {
  /** The variant's tag. */
  type: "deck";

  /** Where each foot stands on the prop or props. */
  feet: IAutoMovieMotionHumanBase.IFeet;

  /** The pull of a tow line, a kite or a sail; none when absent. */
  pull?: IAutoMovieMotionHumanBase.IGlidePull;
}
