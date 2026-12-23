/**
 * A zipper drawn along its teeth.
 *
 * @todo Waits for the engine to draw an opening's rim along a chain of any rig,
 *   and to attach cloth points at declared times. Then those goals and
 *   attachments replace this type.
 */
export interface IAutoMovieMotionMovementClothClosureZipper {
  readonly type: "zipper";

  /**
   * The largest separation the slider accepts between opposing teeth, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly width: number;
}
