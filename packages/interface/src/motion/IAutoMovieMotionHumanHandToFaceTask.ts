import type { IAutoMovieMotionHumanHandToFaceCustomTask } from "./IAutoMovieMotionHumanHandToFaceCustomTask";
import type { IAutoMovieMotionHumanHandToFaceNamedTask } from "./IAutoMovieMotionHumanHandToFaceNamedTask";

/** The task, tagged: one of the table's by name, or a row of its own. */
export type IAutoMovieMotionHumanHandToFaceTask =
  | IAutoMovieMotionHumanHandToFaceNamedTask
  | IAutoMovieMotionHumanHandToFaceCustomTask;
