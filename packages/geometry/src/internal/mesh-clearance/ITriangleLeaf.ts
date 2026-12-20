import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";

export interface ITriangleLeaf {
  type: "leaf";
  /*
   * Projected box as `[minU, minV, maxU, maxV]` enclosing the subtree.
   */
  bounds: number[];
  triangles: IProjectedClearanceTriangle[];
}
