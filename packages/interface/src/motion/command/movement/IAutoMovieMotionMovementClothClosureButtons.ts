/** Spherical buttons that pass through circular apertures. */
export interface IAutoMovieMotionMovementClothClosureButtons {
  readonly type: "buttons";

  /**
   * The radius shared by all buttons, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;
}
