/** Seconds drawn exactly as written. */
export interface IAutoMovieCaptureSamplingExplicit {
  /** Explicit seconds. */
  kind: "at";
  /**
   * The seconds, in the order written, at least one.
   *
   * @minItems 1
   */
  seconds: number[];
}
