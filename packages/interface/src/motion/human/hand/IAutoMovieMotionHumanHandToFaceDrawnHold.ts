import type { IAutoMovieMotionHumanHandToFace } from "./IAutoMovieMotionHumanHandToFace";

/**
 * A hold the seed draws evenly between two bounds.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandToFaceDrawnHold
  extends IAutoMovieMotionHumanHandToFace.IHoldRange {
  /** Discriminator: a drawn range. */
  type: "range";

  /** Absent from a drawn hold. */
  seconds?: never;
}
