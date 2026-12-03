import type { IAutoMovieMotionHumanHandToFace } from "./IAutoMovieMotionHumanHandToFace";

/** A drawn hold saved without its tag. */
export interface IAutoMovieMotionHumanHandToFaceLegacyHoldRange
  extends IAutoMovieMotionHumanHandToFace.IHoldRange {
  /** Absent from an untagged range. */
  type?: never;

  /** Absent from an untagged range. */
  seconds?: never;
}
