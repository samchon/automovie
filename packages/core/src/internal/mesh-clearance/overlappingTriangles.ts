import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";
import type { ITriangleTree } from "./ITriangleTree";
import { overlaps } from "./overlaps";

/*
 * Every tree triangle whose projected box overlaps `bounds`, inclusively.
 */
export function* overlappingTriangles(
  tree: ITriangleTree | null,
  bounds: number[],
): Generator<IProjectedClearanceTriangle> {
  if (tree === null || !overlaps(tree.bounds, bounds)) return;
  if (tree.type === "leaf") {
    for (const triangle of tree.triangles)
      if (overlaps(triangle.bounds, bounds)) yield triangle;
  } else
    for (const child of tree.children)
      yield* overlappingTriangles(child, bounds);
}
