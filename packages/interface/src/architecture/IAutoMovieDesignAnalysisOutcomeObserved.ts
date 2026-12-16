/** The success variant of `IAutoMovieDesignAnalysisOutcome`. */
export interface IAutoMovieDesignAnalysisOutcomeObserved {
  /** The reading ran and produced candidates. */
  success: true;

  /**
   * Candidate ids this analysis produced; at least one, each resolving in the
   * document and named once.
   *
   * An analysis reads one frame, so every candidate here is built from marks
   * on that same frame. Correlating two sheets is the authored building's job
   * through {@link IAutoMovieDesignEvidence}, which may cite candidates from
   * any frame of any document.
   *
   * @minItems 1
   * @uniqueItems
   */
  candidates: string[];
}
