/** The `type: "not-run"` failure variant of `IAutoMovieAnalysisOutcome`. */
export interface IAutoMovieAnalysisOutcomeNotRun {
  /** An adapter exists but was not executed. */
  success: false;

  /** Discriminant: an adapter exists but its input was not supplied. */
  type: "not-run";

  /** Non-blank statement of why it was skipped. */
  reason: string;

  /** Non-blank statement of the input that would let it run. */
  remedy: string;
}
