/** Plan coordinates of a vertex-mean anchor on the selected convex piece. */
export interface IAutoMovieFootprintInteriorPointAnchor {
  /**
   * Fresh anchor's world X coordinate in metres, the arithmetic mean of the
   * chosen convex piece's vertex x values.
   */
  x: number;

  /**
   * Fresh anchor's world Z coordinate in metres, paired with x; height must
   * be evaluated by the surface owner.
   */
  z: number;
}
