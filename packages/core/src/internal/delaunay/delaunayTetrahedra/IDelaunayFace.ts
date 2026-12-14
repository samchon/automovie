/**
 * A face of a removed tetrahedron: its corners in the tetrahedron's order, and
 * from the least to the greatest.
 */
export interface IDelaunayFace {
  /**
   * Its corners in the tetrahedron's order.
   */
  corners: readonly [number, number, number];

  /**
   * The least corner.
   */
  low: number;

  /**
   * The corner between the least and the greatest.
   */
  middle: number;

  /**
   * The greatest corner.
   */
  high: number;
}
