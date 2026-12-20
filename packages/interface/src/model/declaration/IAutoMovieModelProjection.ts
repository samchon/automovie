/** Signed component of a measured length along a reference axis. */
export interface IAutoMovieModelProjection<Dimension extends string = string> {
  readonly type: "projection";
  /** Length in metres. The projection is also in metres. */
  readonly length: Dimension;
  /** Angle in degrees between the segment and the reference axis. */
  readonly angle: Dimension;
}
