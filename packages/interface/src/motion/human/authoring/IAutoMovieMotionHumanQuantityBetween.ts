import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * A number drawn evenly between two bounds, once for each occurrence.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanQuantityBetween
  extends IAutoMovieMotionHumanVariation.IBetween {
  /** The variant's tag. */
  type: "between";
}
