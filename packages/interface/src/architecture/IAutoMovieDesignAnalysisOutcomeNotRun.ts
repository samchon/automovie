/** The `type: "not-run"` failure variant of `IAutoMovieDesignAnalysisOutcome`. */
export interface IAutoMovieDesignAnalysisOutcomeNotRun {
  /** The reading is possible but was not executed. */
  success: false;

  /** Discriminant: the reading is possible but was never executed. */
  type: "not-run";

  /** Non-blank statement of why it was skipped. */
  reason: string;
}
