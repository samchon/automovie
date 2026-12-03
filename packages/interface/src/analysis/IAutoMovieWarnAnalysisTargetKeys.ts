import type { IAutoMovieAnalysisTarget } from "./IAutoMovieAnalysisTarget";
import type { IAutoMovieAnalysisWarning } from "./IAutoMovieAnalysisWarning";

/** Data and callback contracts shared by the WarnAnalysisTargetKeys operations. */
export namespace IAutoMovieWarnAnalysisTargetKeys {
  /**
   * Report every declared target that names no metric the study reports, as a
   * `target-key-unknown` warning in declared order.
   *
   * A target whose metric produced no value is not reported here; it already
   * reaches the report as a gap. `keys` is the union across all runs.
   */
  export interface IProps {
    /** Targets the production declared, already checked. */
    targets: readonly IAutoMovieAnalysisTarget[];

    /** Every metric key the study reports, across all of its runs. */
    keys: readonly string[];

    /**
     * Caller-owned sink the unmatched targets are appended to, in declared
     * order.
     */
    warnings: IAutoMovieAnalysisWarning[];
  }
}
