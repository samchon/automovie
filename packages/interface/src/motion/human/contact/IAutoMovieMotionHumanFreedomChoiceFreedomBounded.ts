/** The `kind: "bounded"` variant of `Freedom`. */
export interface IAutoMovieMotionHumanFreedomChoiceFreedomBounded {
  /**
   * Coordinate-domain discriminant: finite bounded interval or periodic
   * wrapped coordinate.
   */
  kind: "bounded";
  /** Search increment in the coordinate's own units. */
  step: number;
  /** Inclusive lower coordinate bound in the coordinate's own units. */
  least: number;
  /** Inclusive upper coordinate bound in the coordinate's own units. */
  greatest: number;
}
