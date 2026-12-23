/**
 * A held prop's frame, read from the holding hand and its custody offset.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetHeld {
  /** The variant. */
  type: "held";

  /** The prop's subject. */
  prop: string;
}
