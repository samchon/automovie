/** Resolve the hand, custody and height before observing the physical grip. */
export interface IAutoMovieMotionPickUpLiftLaw {
  /** The admission stage of a pickup. */
  readonly type: "pickUpLift";

  /** Local name of the original pickup request. */
  readonly action: string;
}
