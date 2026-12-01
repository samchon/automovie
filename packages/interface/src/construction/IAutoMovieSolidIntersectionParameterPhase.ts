/** The `kind: "phase"` variant of `Parameter`. */
export interface IAutoMovieSolidIntersectionParameterPhase {
  /**
   * Uses the part's v directly as t; the current one-turn trace advances t by
   * 2pi, so this mode requires a compatible radian chart.
   */
  kind: "phase";
}
