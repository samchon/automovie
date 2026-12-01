/**
 * The `type: "unsupported"` failure variant of
 * `IAutoMovieDesignAnalysisOutcome`.
 */
export interface IAutoMovieDesignAnalysisOutcomeUnsupported {
  /** This host cannot perform the reading at all. */
  success: false;

  /** Discriminant: this host has no means to perform the reading. */
  type: "unsupported";

  /** Non-blank statement of what is missing. */
  reason: string;
}
