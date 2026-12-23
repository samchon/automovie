import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * One of several weighted options, drawn once for each occurrence.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanQuantityChoice
  extends IAutoMovieMotionHumanVariation.IChoice {
  /** The variant's tag. */
  type: "choice";
}
