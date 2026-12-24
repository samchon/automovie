import { AutoMovieGeometryMeshQueryHierarchyOperations } from "@automovie/geometry";
import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { IGarmentPlace } from "./IGarmentPlace";
import type { boxGarmentSheet } from "./boxGarmentSheet";
import { measureGarmentFace } from "./measureGarmentFace";

const { boundMeshQueryPoint } = AutoMovieGeometryMeshQueryHierarchyOperations;

/**
 * Find the place of a surface nearest to a point.
 *
 * @param within Squared distance beyond which no place counts.
 */
export function findGarmentPlace(
  root: IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry>,
  indices: ArrayLike<number>,
  positions: ArrayLike<number>,
  point: readonly [number, number, number],
  within: number = Infinity,
): IGarmentPlace | null {
  const weights: Float64Array = new Float64Array(3);
  let shares: [number, number, number] = [0, 0, 0];
  let [found, least]: [number, number] = [-1, within];
  visit(root, boundMeshQueryPoint(root, point));
  return found < 0 ? null : { face: found, shares, distance: least };

  function visit(
    node: IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry>,
    bound: number,
  ): void {
    if (bound >= least) return;
    if (node.type === "branch") {
      const left: number = boundMeshQueryPoint(node.left, point);
      const right: number = boundMeshQueryPoint(node.right, point);
      if (left <= right) {
        visit(node.left, left);
        visit(node.right, right);
      } else {
        visit(node.right, right);
        visit(node.left, left);
      }
      return;
    }
    for (const entry of node.triangles) {
      if (boundMeshQueryPoint(entry, point, least) >= least) continue;
      const distance: number = measureGarmentFace(
        indices,
        positions,
        entry.face,
        ...point,
        weights,
      );
      if (distance >= least) continue;
      [least, found] = [distance, entry.face];
      shares = [weights[0]!, weights[1]!, weights[2]!];
    }
  }
}
