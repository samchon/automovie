/** A zipper drawn along its teeth. */
export interface IAutoMovieMotionMovementClothClosureZipper {
  readonly type: "zipper";

  /**
   * The largest separation the slider accepts between opposing teeth, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly width: number;
}
