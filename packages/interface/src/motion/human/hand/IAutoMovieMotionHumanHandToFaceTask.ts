import type { IAutoMovieMotionHumanHandToFaceCustomTask } from "./IAutoMovieMotionHumanHandToFaceCustomTask";
import type { IAutoMovieMotionHumanHandToFaceNamedTask } from "./IAutoMovieMotionHumanHandToFaceNamedTask";

/**
 * The task, tagged: one of the table's by name, or a row of its own.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type IAutoMovieMotionHumanHandToFaceTask =
  | IAutoMovieMotionHumanHandToFaceNamedTask
  | IAutoMovieMotionHumanHandToFaceCustomTask;
