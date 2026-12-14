import type { ITriangleTree } from "./ITriangleTree";

export interface ITriangleBranch {
  type: "branch";
  bounds: number[];
  children: [ITriangleTree, ITriangleTree];
}
