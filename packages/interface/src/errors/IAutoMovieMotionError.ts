import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";
import type { IAutoMovieErrorFeasible } from "./IAutoMovieErrorFeasible";

/**
 * A finding about the cues that a prepared drawing plays, such as those of a drawn
 * face.
 *
 * What a staging cannot do is an `IAutoMovieCompilerFinding` instead.
 */
export interface IAutoMovieMotionError extends IAutoMovieErrorBase<
  "motion",
  IAutoMovieMotionError.Kind
> {
  /** Parameter that produced the finding. */
  readonly axis: string;

  /** Feasible inputs, or null when no range or list applies. */
  readonly feasible: IAutoMovieErrorFeasible | null;
}

/** Companion types of {@link IAutoMovieMotionError}. */
export namespace IAutoMovieMotionError {
  /**
   * The classes of finding, each repaired at a different place:
   *
   * - `parameter`: a value outside what the cue accepts; change the value.
   * - `channel`: two values claim one channel at one time; keep one of them.
   * - `cut`: a cue begins before the one before it ends; move one of them.
   */
  export type Kind = "parameter" | "channel" | "cut";
}
