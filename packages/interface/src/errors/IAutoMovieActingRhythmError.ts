import type { IAutoMovieInspectionDiagnostics } from "../render/inspection/IAutoMovieInspectionDiagnostics";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * An acting continuity finding over an observed span of the film.
 *
 * @todo Waits for the engine to report a failed constraint with its frames,
 *   interval, value and bound. Then that finding replaces the human law here.
 */
export interface IAutoMovieActingRhythmError extends IAutoMovieErrorBase<
  "rhythm",
  "stop-start" | "frozen-hold" | "facing-drift"
> {
  /** Start and end on the film clock in seconds. */
  readonly span: IAutoMovieInspectionDiagnostics.IInterval;
}
