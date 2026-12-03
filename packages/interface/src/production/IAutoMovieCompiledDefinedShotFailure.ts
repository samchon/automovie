import type { IAutoMovieAuthoringDiagnostic } from "./IAutoMovieAuthoringDiagnostic";

/** The `success: false` variant of `IAutoMovieCompiledDefinedShot`. */
export interface IAutoMovieCompiledDefinedShotFailure {
  /** No shot artifact was emitted. */
  success: false;

  /**
   * Every diagnostic from the first phase that failed; later phases did not
   * run. An unexpected exception yields one `pipeline-failed` diagnostic
   * naming the phase it escaped from.
   */
  diagnostics: IAutoMovieAuthoringDiagnostic[];
}
