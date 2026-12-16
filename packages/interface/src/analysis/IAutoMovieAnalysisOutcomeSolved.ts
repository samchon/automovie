import type { IAutoMovieAnalysisMetric } from "./IAutoMovieAnalysisMetric";
import type { IAutoMovieAnalysisSample } from "./IAutoMovieAnalysisSample";
import type { IAutoMovieAnalysisWarning } from "./IAutoMovieAnalysisWarning";

/** The success variant of `IAutoMovieAnalysisOutcome`. */
export interface IAutoMovieAnalysisOutcomeSolved {
  /** The solver ran and produced results. */
  success: true;

  /**
   * At least one metric, keys unique; each one measured or explicitly gapped.
   *
   * @minItems 1
   */
  metrics: IAutoMovieAnalysisMetric[];

  /**
   * Spatial field, possibly empty and at most the engine's
   * `AutoMovieCoreAnalysisMaxSamples` (4096); every key must name a
   * measured metric.
   */
  samples: IAutoMovieAnalysisSample[];

  /** Non-fatal observations about the inputs. */
  warnings: IAutoMovieAnalysisWarning[];
}
