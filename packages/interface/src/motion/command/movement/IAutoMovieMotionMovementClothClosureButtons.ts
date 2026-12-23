/**
 * Spherical buttons that pass through circular apertures.
 *
 * @todo Waits for the engine to draw an opening's rim along a chain of any rig,
 *   and to attach cloth points at declared times. Then those goals and
 *   attachments replace this type.
 */
export interface IAutoMovieMotionMovementClothClosureButtons {
  readonly type: "buttons";

  /**
   * The radius shared by all buttons, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;
}
