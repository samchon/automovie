/** An earlier untagged parts balance, read as `IBalanceParts`. */
export interface IAutoMovieMotionHumanBodyFitTypesLegacyBalanceParts {
  /** Absent: the supplied `parts` identifies the variant. */
  type?: never;

  /**
   * Patterns selecting which bearing parts contribute support candidates to
   * the balance hull; matched against each bearing pattern's source.
   */
  parts: readonly RegExp[];
}
