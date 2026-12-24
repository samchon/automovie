import type { IAutoMovieMotionHumanHandToFaceRows } from "./IAutoMovieMotionHumanHandToFaceRows";

/**
 * A task of the table, by name.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandToFaceNamedTask {
  /** Discriminator: a task by name. */
  type: "named";

  /** The task's name in the table. */
  name: IAutoMovieMotionHumanHandToFaceRows.Task;

  /** Absent from a named task. */
  row?: never;
}
