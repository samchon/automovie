/** A point of a mesh by the triangle that holds it. */
export interface IChartPoint {
  /** The triangle's vertices. */
  vertices: [number, number, number];

  /** The point's barycentric weights over them, each 0 to 1. */
  weights: [number, number, number];
}
