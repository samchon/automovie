import type { IAutoMovieAnalysisMetricGap } from "./IAutoMovieAnalysisMetricGap";
import type { IAutoMovieAnalysisTarget } from "./IAutoMovieAnalysisTarget";
import type { IAutoMovieAnalysisWarning } from "./IAutoMovieAnalysisWarning";

/** Data and callback contracts shared by the AnalysisMetricInput operations. */
export namespace IAutoMovieAnalysisMetricInput {
  /**
   * Build one metric, resolving the target the production declared for it.
   *
   * A target in the wrong unit is dropped with a `target-unit-mismatch`
   * warning, so the metric reads `untargeted`. Passing a value and a gap
   * together, or neither, throws. A metric with no value never carries a
   * target. Units compare as exact strings, and the first target with the
   * metric's key decides.
   */
  export interface IProps {
    /** Open metric key, such as `workplane.total.illuminance`. */
    key: string;

    /** Unit the value is produced in, compared exactly with a target's unit. */
    unit: string;

    /** Measured value, or `null` when the solver produced none. */
    value: number | null;

    /**
     * Targets the production declared, already checked for shape and
     * uniqueness.
     */
    targets: readonly IAutoMovieAnalysisTarget[];

    /** Caller-owned sink the resolver appends a unit-mismatch warning to. */
    warnings: IAutoMovieAnalysisWarning[];

    /** Why no value exists; required exactly when `value` is null. */
    gap?: IAutoMovieAnalysisMetricGap;

    /**
     * Which kind of absence a null value is: `unsupported` when the solver
     * cannot compute it at all, `not-run` (the default) when this study lacked
     * an input.
     */
    status?: "unsupported" | "not-run";
  }
}
