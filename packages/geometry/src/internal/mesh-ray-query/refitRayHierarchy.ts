import type { AutoMovieGeometrySpatialSearchOperations } from "../../operations/AutoMovieGeometrySpatialSearchOperations";
import { AutoMovieGeometryMeshRayQueryOperations } from "../../operations/AutoMovieGeometryMeshRayQueryOperations";
import type { IRayRefitTopology } from "./IRayRefitTopology";

type IRayHierarchy = AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;
const refitRayHierarchyBoxes = AutoMovieGeometryMeshRayQueryOperations.refitRayHierarchyBoxes;

// Each live caster owns its coordinates and boxes. Both leaf bounds and ray
// intersections read the same binary64 snapshot, including shared endpoints.
// https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/geometry/bvh/BVH_model-inl.h#L942-L1027
export function refitRayHierarchy(
  tree: IRayRefitTopology,
  positions: readonly number[],
): IRayHierarchy {
  const { leftChild, rightChild, first, span, order, indices, sources } = tree;
  const corner: Float64Array = new Float64Array(3 * sources.length);
  for (let i: number = 0; i < sources.length; ++i) {
    const start: number = 3 * sources[i]!;
    corner[3 * i] = positions[start]!;
    corner[3 * i + 1] = positions[start + 1]!;
    corner[3 * i + 2] = positions[start + 2]!;
  }
  return {
    box: refitRayHierarchyBoxes(tree, corner, indices),
    indices,
    leftChild,
    rightChild,
    first,
    span,
    order,
    corner,
  };
}
