/** The `kind: "exaggerated"` variant of `IAutoMoviePerformanceMode`. */
export interface IAutoMoviePerformanceModeExaggerated {
  /** Solver behavior with reviewed departures. */
  kind: "exaggerated";
  /** Positive multiplier on incoming impulses. */
  impulse: number;
  /** Nonnegative multiplier on gravity. */
  gravity: number;
  /** Positive multiplier on contact compliance. */
  compliance: number;
  /** Screenplay/settings reason for the departure. */
  reason: string;
}
