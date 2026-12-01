/** A point over a prop's surface (`AutoMovieMotionHumanObject.over`). */
export interface IAutoMovieMotionHumanObjectOver {
  /** The point lies over the surface's outline. */
  success: true;

  /** Metres above the surface along its normal; negative below it. */
  height: number;

  /** Metres to the outline's nearest edge, 0 or more. */
  inside: number;
}
