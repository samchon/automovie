/** The point of a surface nearest to another point. */
export interface INearestSurfacePoint {
  /** The triangle that holds it, the first among equally near ones. */
  triangle: number;

  /** Its shares of the triangle's three corners, each 0 to 1 and one in all. */
  weights: [number, number, number];

  /** The point itself, in the frame and the unit of the surface. */
  point: [number, number, number];

  /** The way from the asked point to it, in the unit of the surface. */
  distance: number;

  /**
   * The most that rounding puts `distance` off the least distance to the triangles as stored.
   *
   * With `enough`, this holds only where `distance + error` exceeds it. Otherwise the search may
   * have stopped early, and the least distance is only known to be at most `enough`.
   */
  error: number;
}
