/** The `kind: "measurement"` variant of `IAutoMovieGeometryResult`. */
export interface IAutoMovieGeometryResultMeasurement {
  /** Generic current-compile measurement. */
  kind: "measurement";

  /**
   * Query-specific named metrics; each metric's units and meaning belong to
   * that query.
   */
  values: Record<string, number | string | boolean>;
}
