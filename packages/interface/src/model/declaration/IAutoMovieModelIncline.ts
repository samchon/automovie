/** Segment length in metres from a measured horizontal run and pitch. */
export interface IAutoMovieModelIncline<Dimension extends string = string> {
  readonly type: "incline";
  /** Positive horizontal run in metres. */
  readonly run: Dimension;
  /** Pitch from horizontal in degrees, strictly between -90 and 90. */
  readonly angle: Dimension;
}
