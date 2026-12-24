import type { IAutoMovieCompilerInspection } from "./IAutoMovieCompilerInspection";

/** Measure what is displayed. `AutoMovieCompiler.audit` judges the motion of a staging. */
export interface IAutoMovieCompilerMotionAudit {
  /** Measure geometry that is already placed in the world. */
  readonly inspection: IAutoMovieCompilerInspection;
}
