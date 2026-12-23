/**
 * Two Cartesian coordinates in a plane.
 *
 * The same shape carries positions in metres, directions without a unit and
 * pairs of factors. The containing field names the plane and its axes, such as
 * a boundary's own face, a lathe's radius and height, or a cloth's grain.
 */
export interface IAutoMovieVector2 {
  /** Coordinate along the plane's first axis. */
  x: number;

  /** Coordinate along the plane's second axis. */
  y: number;
}
