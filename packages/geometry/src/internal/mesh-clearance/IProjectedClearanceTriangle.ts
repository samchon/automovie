/*
 * One triangle projected to the clearance plane, depth as the third value.
 */
export interface IProjectedClearanceTriangle {
  /*
   * Corners as `[u, v, depth]`.
   */
  points: number[][];

  /*
   * Original vertex indices of the corners.
   */
  vertices: number[];

  /*
   * Original triangle ordinal.
   */
  ordinal: number;

  /*
   * Twice the signed projected area; zero for a triangle parallel to the axis.
   */
  area: number;

  /*
   * Projected box as `[minU, minV, maxU, maxV]`.
   */
  bounds: number[];
}
