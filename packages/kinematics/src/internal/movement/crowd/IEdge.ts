/**
 * One edge of a convex polygon.
 */
export interface IEdge {
  /**
   * Its first corner.
   */
  x: number;
  z: number;

  /**
   * From its first corner to its second.
   */
  dx: number;
  dz: number;

  /**
   * Its length, metres.
   */
  length: number;

  /**
   * Its outward unit normal.
   */
  nx: number;
  nz: number;
}
