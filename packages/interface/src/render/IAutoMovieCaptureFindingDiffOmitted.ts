/** No comparison, because a record lacks diagnostics. */
export interface IAutoMovieCaptureFindingDiffOmitted {
  /** At least one record has no diagnostics, so no finding was compared. */
  success: false;
  /**
   * The records without diagnostics: the earlier round's, this round's, or
   * both.
   */
  lacking: ("earlier" | "current")[];
}
