/** Seconds drawn exactly as written. */
export interface IAutoMovieCaptureSamplingExplicit {
  /** Explicit seconds. */
  kind: "at";
  /** The seconds, in the order written, at least one. */
  seconds: number[];
}
