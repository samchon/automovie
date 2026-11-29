import type { IAutoMovieAnalysisMetric } from "./IAutoMovieAnalysisMetric";
import type { IAutoMovieAnalysisSample } from "./IAutoMovieAnalysisSample";
import type { IAutoMovieAnalysisWarning } from "./IAutoMovieAnalysisWarning";

/**
 * What one analysis run actually produced.
 *
 * Only the `solved` arm may carry results. `unsupported` means the host has no
 * adapter for what was asked; `not-run` means an adapter exists but its input
 * was not supplied. Both carry a reason and a remedy and have no field for a
 * metric, a sample or a warning, so an absent analysis cannot be dressed as a
 * clean one.
 *
 * The shape matches `IAutoMovieDesignAnalysisOutcome` with `observed` renamed
 * to `solved`, because a solver computes rather than observes; the two negative
 * arms keep the same spelling in both contracts.
 */
export type IAutoMovieAnalysisOutcome =
  | IAutoMovieAnalysisOutcome.ISolved
  | IAutoMovieAnalysisOutcome.IUnsupported
  | IAutoMovieAnalysisOutcome.INotRun;

/** Named shapes of `IAutoMovieAnalysisOutcome`. */
export namespace IAutoMovieAnalysisOutcome {
  /** The success variant of `IAutoMovieAnalysisOutcome`. */
  export interface ISolved {
    /** The solver ran and produced results. */
    success: true;

    /** At least one metric, keys unique; each one measured or explicitly gapped. */
    metrics: IAutoMovieAnalysisMetric[];

    /**
     * Spatial field, possibly empty and at most the engine's
     * `AutoMovieEngineAnalysisMaxSamples` (4096); every key must name a
     * measured metric.
     */
    samples: IAutoMovieAnalysisSample[];

    /** Non-fatal observations about the inputs. */
    warnings: IAutoMovieAnalysisWarning[];
  }

  /** The `type: "unsupported"` failure variant of `IAutoMovieAnalysisOutcome`. */
  export interface IUnsupported {
    /** This host cannot perform the analysis at all. */
    success: false;

    /** Discriminant: the host has no adapter for the requested analysis. */
    type: "unsupported";

    /** Non-blank statement of what is missing. */
    reason: string;

    /** Non-blank statement of what would make it possible. */
    remedy: string;
  }

  /** The `type: "not-run"` failure variant of `IAutoMovieAnalysisOutcome`. */
  export interface INotRun {
    /** An adapter exists but was not executed. */
    success: false;

    /** Discriminant: an adapter exists but its input was not supplied. */
    type: "not-run";

    /** Non-blank statement of why it was skipped. */
    reason: string;

    /** Non-blank statement of the input that would let it run. */
    remedy: string;
  }
}
