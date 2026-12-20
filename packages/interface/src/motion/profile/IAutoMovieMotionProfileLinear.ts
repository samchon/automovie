/** Constant-rate travel between two authored keys on the film clock. */
export interface IAutoMovieMotionProfileLinear {
  /** Select linear interpolation without easing. */
  readonly type: "linear";

  /** Value held through the opening key, in the joint's unit. */
  readonly from: number;

  /** Value held from the closing key, in the joint's unit. */
  readonly to: number;

  /** Opening film second relative to the track origin. */
  readonly start: number;

  /** Closing film second, strictly later than the opening key. */
  readonly end: number;
}
