import type { ITriangleBranch } from "./ITriangleBranch";
import type { ITriangleLeaf } from "./ITriangleLeaf";

/*
 * A node of the back-triangle tree: a leaf of triangles or two children.
 */
export type ITriangleTree = ITriangleLeaf | ITriangleBranch;
