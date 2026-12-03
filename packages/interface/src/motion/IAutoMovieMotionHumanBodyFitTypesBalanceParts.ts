/** Balance over the hull of the named bearing parts' support candidates. */
export interface IAutoMovieMotionHumanBodyFitTypesBalanceParts {
  /** Discriminant of balance over named bearing parts. */
  type: "parts";

  /**
   * Patterns selecting which bearing parts contribute support candidates to
   * the balance hull; matched against each bearing pattern's source.
   */
  parts: readonly RegExp[];
}
