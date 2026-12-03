/** The `type: "unsupported"` failure variant of `IAutoMovieAnalysisOutcome`. */
export interface IAutoMovieAnalysisOutcomeUnsupported {
  /** This host cannot perform the analysis at all. */
  success: false;

  /** Discriminant: the host has no adapter for the requested analysis. */
  type: "unsupported";

  /** Non-blank statement of what is missing. */
  reason: string;

  /** Non-blank statement of what would make it possible. */
  remedy: string;
}
