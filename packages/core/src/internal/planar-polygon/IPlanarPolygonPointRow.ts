/** One row of a point's box. */
export interface IPlanarPolygonPointRow {
  /** The row's coefficients on x and y. */
  a: [number, number];

  /** The row's bound, metres. */
  b: number;
}
