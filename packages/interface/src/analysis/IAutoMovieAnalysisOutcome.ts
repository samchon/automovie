import type { IAutoMovieAnalysisOutcomeNotRun } from "./IAutoMovieAnalysisOutcomeNotRun";
import type { IAutoMovieAnalysisOutcomeSolved } from "./IAutoMovieAnalysisOutcomeSolved";
import type { IAutoMovieAnalysisOutcomeUnsupported } from "./IAutoMovieAnalysisOutcomeUnsupported";

/**
 * What one analysis run actually produced.
 *
 * Only the `solved` arm carries results. `unsupported` means no adapter exists
 * for the request; `not-run` means an adapter exists but its input was not
 * supplied. Both negative arms carry a reason and a remedy and no metric,
 * sample or warning.
 */
export type IAutoMovieAnalysisOutcome =
  | IAutoMovieAnalysisOutcomeSolved
  | IAutoMovieAnalysisOutcomeUnsupported
  | IAutoMovieAnalysisOutcomeNotRun;
