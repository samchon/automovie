import type { IAutoMovieMotionHumanWeapon } from "../human/templates/activity/IAutoMovieMotionHumanWeapon";

/** Let a limb stop where it first meets another performer within a window. */
export interface IAutoMovieMotionHumanPartOfferLimb<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "offerLimb";

  /** The limb and its window. */
  readonly props: IAutoMovieMotionHumanWeapon.IOffer<Instant>;
}
