/**
 * White contours of back-face shells extruded along vertex normals over black
 * fills, on black.
 */
export interface IAutoMovieControlRecordOutlineHull {
  /** The pass. */
  pass: "outline";

  /** Inverted-hull contours. */
  kind: "inverted-hull";

  /**
   * Model-space extrusion of the shells; object scale and projection change
   * the drawn line weight.
   */
  edgeWidth: number;
}
