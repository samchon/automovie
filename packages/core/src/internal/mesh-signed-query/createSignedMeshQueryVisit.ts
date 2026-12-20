import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { AutoMovieGeometryMeshQueryHierarchyOperations as SharedMeshQueryHierarchy } from "@automovie/geometry";
const boundMeshQueryPoint = SharedMeshQueryHierarchy.boundMeshQueryPoint;
import type { IBest } from "./IBest";
import type { ISignedMeshNormal } from "./ISignedMeshNormal";
import type { ITriangle } from "./ITriangle";
import { consider } from "./consider";

/*
 * Nearest-first traversal of the hierarchy. A node is entered whenever its box
 * is no farther than the running best, and its children's box distances are
 * measured once here and passed down, so the order and pruning match a
 * traversal that re-measured them on entry without the repeated work. Leaf
 * bounds stop only on strict excess; the current-point seed was already
 * tested.
 */
export function createSignedMeshQueryVisit(
  node: IAutoMovieMeshQueryHierarchy<ITriangle>,
  nodeBound: number,
  point: readonly number[],
  vertexNormals: ISignedMeshNormal[],
  rim: ReadonlySet<number>,
  best: IBest,
): void {
  if (nodeBound > best.distance2) return;
  if (node.type === "leaf") {
    // A triangle's own box bounds its distance from below exactly as a node's
    // box does, so one that cannot be as near as the running best is skipped
    // by the same rule before its projection.
    for (const triangle of node.triangles)
      if (
        triangle !== best.seed &&
        boundMeshQueryPoint(triangle, point, best.distance2) <= best.distance2
      )
        consider(point, triangle, vertexNormals, rim, best);
    return;
  }
  const left: number = boundMeshQueryPoint(node.left, point);
  const right: number = boundMeshQueryPoint(node.right, point);
  if (left <= right) {
    createSignedMeshQueryVisit(
      node.left,
      left,
      point,
      vertexNormals,
      rim,
      best,
    );
    createSignedMeshQueryVisit(
      node.right,
      right,
      point,
      vertexNormals,
      rim,
      best,
    );
  } else {
    createSignedMeshQueryVisit(
      node.right,
      right,
      point,
      vertexNormals,
      rim,
      best,
    );
    createSignedMeshQueryVisit(
      node.left,
      left,
      point,
      vertexNormals,
      rim,
      best,
    );
  }
}
