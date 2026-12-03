/** The `kind: "wrapped"` variant of `Freedom`. */
export interface IAutoMovieMotionHumanFreedomChoiceFreedomWrapped {
  /**
   * Coordinate-domain discriminant: finite bounded interval or periodic
   * wrapped coordinate.
   */
  kind: "wrapped";
  /** Search increment in the coordinate's own units. */
  step: number;
  /** Positive wrapping period in the coordinate's own units. */
  period: number;
}
