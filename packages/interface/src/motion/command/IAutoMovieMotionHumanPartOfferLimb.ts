import type { IAutoMovieMotionHumanWeapon } from "../human/templates/activity/IAutoMovieMotionHumanWeapon";

/**
 * Let a limb stop where it first meets another performer within a window.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartOfferLimb<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "offerLimb";

  /** The limb and its window. */
  readonly props: IAutoMovieMotionHumanWeapon.IOffer<Instant>;
}
