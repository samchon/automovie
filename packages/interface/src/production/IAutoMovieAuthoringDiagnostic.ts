import type { IAutoMovieConstraintError } from "../validation/IAutoMovieConstraintError";

/** A located authoring finding with its effect on the compiled shot. */
export interface IAutoMovieAuthoringDiagnostic extends IAutoMovieConstraintError {
  /** Stable authoring category, independent of the underlying constraint kind. */
  code:
    | "builder-failed"
    | "contract-mismatch"
    | "contract-realization-failed"
    | "stage-invalid"
    | "stage-warning"
    | "blocking-invalid"
    | "blocking-warning"
    | "performance-invalid"
    | "performance-warning"
    | "pipeline-failed";

  /** Pipeline phase that owns the correction. */
  phase:
    | "build"
    | "stage"
    | "blocking"
    | "performance"
    | "contract"
    | "continuity";

  /** Why the finding affects confidence in the authored shot. */
  impact: string;
}
