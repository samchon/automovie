import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * The seconds a performer takes to answer a stimulus they wait for.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanQuantityReaction
  extends IAutoMovieMotionHumanVariation.IReaction {
  /** The variant's tag. */
  type: "latency";
}
