import type { IAutoMovieMotionHumanHandToFaceRows } from "./IAutoMovieMotionHumanHandToFaceRows";

/** A task of the table, by name. */
export interface IAutoMovieMotionHumanHandToFaceNamedTask {
  /** Discriminator: a task by name. */
  type: "named";

  /** The task's name in the table. */
  name: IAutoMovieMotionHumanHandToFaceRows.Task;

  /** Absent from a named task. */
  row?: never;
}
