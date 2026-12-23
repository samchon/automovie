import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";

/**
 * A body on any other base.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBasePlain {
  /** The discriminator. */
  kind: Exclude<IAutoMovieMotionHumanBase.Kind, "seated">;
}
