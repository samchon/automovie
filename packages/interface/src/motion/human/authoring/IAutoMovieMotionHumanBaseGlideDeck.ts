import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";

/**
 * A glide on a moving prop: a skateboard, surfboard, snowboard or water ski.
 * The prop's own motion carries the body.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseGlideDeck {
  /** The variant's tag. */
  type: "deck";

  /** Where each foot stands on the prop or props. */
  feet: IAutoMovieMotionHumanBase.IFeet;

  /** The pull of a tow line, a kite or a sail; none when absent. */
  pull?: IAutoMovieMotionHumanBase.IGlidePull;
}
