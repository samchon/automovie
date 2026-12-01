import type { IAutoMovieMotionHumanHandToFaceRows } from "./IAutoMovieMotionHumanHandToFaceRows";

/** A task the production states as its own row. */
export interface IAutoMovieMotionHumanHandToFaceCustomTask {
  /** Discriminator: a task row. */
  type: "row";

  /** The production's own row of the touch generator. */
  row: IAutoMovieMotionHumanHandToFaceRows.IRow;

  /** Absent from a task row. */
  name?: never;
}
