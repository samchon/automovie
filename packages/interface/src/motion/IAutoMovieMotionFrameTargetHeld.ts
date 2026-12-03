/** A held prop's frame, read from the holding hand and its custody offset. */
export interface IAutoMovieMotionFrameTargetHeld {
  /** The variant. */
  type: "held";

  /** The prop's subject. */
  prop: string;
}
