import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";

/**
 * A glide of a bare body part along the ground until friction stops it.
 *
 * @template Instant The instants the phases name.
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseGlideBody<
  Instant extends string = string,
> extends Omit<IAutoMovieMotionHumanBase.ISlide<Instant>, "phases"> {
  /** The variant's tag. */
  type: "body";
}
