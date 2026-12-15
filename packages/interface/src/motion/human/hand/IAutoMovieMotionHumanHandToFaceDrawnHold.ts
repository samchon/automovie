import type { IAutoMovieMotionHumanHandToFace } from "./IAutoMovieMotionHumanHandToFace";

/** A hold the seed draws evenly between two bounds. */
export interface IAutoMovieMotionHumanHandToFaceDrawnHold
  extends IAutoMovieMotionHumanHandToFace.IHoldRange {
  /** Discriminator: a drawn range. */
  type: "range";

  /** Absent from a drawn hold. */
  seconds?: never;
}
