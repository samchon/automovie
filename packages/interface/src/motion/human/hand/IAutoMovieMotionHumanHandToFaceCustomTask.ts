import type { IAutoMovieMotionHumanHandToFaceRows } from "./IAutoMovieMotionHumanHandToFaceRows";

/**
 * A task the production states as its own row.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandToFaceCustomTask {
  /** Discriminator: a task row. */
  type: "row";

  /** The production's own row of the touch generator. */
  row: IAutoMovieMotionHumanHandToFaceRows.IRow;

  /** Absent from a task row. */
  name?: never;
}
