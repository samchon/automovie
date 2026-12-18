import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";

/**
 * A glide of a bare body part along the ground until friction stops it.
 *
 * @template Instant The instants the phases name.
 */
export interface IAutoMovieMotionHumanBaseGlideBody<
  Instant extends string = string,
> extends Omit<IAutoMovieMotionHumanBase.ISlide<Instant>, "phases"> {
  /** The variant's tag. */
  type: "body";
}
