import type { IAutoMovieMotionHumanHandToFaceRows } from "./IAutoMovieMotionHumanHandToFaceRows";

/** A task row saved without its tag. */
export interface IAutoMovieMotionHumanHandToFaceLegacyTask
  extends IAutoMovieMotionHumanHandToFaceRows.IRow {
  /** Absent from an untagged row. */
  type?: never;
}
