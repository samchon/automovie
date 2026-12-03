import type { IAutoMovieAnalysisRun } from "./IAutoMovieAnalysisRun";

/** Data and callback contracts shared by the ValidateAnalysisRun operations. */
export namespace IAutoMovieValidateAnalysisRun {
  /**
   * Validate one analysis run as evidence.
   *
   * Recomputes the digest, so a run edited after sealing fails. Passing
   * `revision` also reports a run on an older revision as stale. Violations are
   * returned, rooted at `$input`, not thrown; a missing nested field throws a
   * `TypeError`.
   */
  export interface IProps {
    /** Run to check; it must already have the declared shape. */
    run: IAutoMovieAnalysisRun;

    /** Current design revision, when staleness is being checked. */
    revision?: string;
  }
}
