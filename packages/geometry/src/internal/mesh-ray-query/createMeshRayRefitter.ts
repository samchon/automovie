import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieMesh,
} from "@automovie/interface";

import * as AutoMovieGeometryMeshTopologyOperations from "../../operations/AutoMovieGeometryMeshTopologyOperations";
import * as AutoMovieGeometrySpatialSearchOperations from "../../operations/AutoMovieGeometrySpatialSearchOperations";
import type { IRayRefitTopology } from "./IRayRefitTopology";
import { castRayHierarchy } from "./castRayHierarchy";
import { prepareRayRefitTopology } from "./prepareRayRefitTopology";
import { refitRayHierarchy } from "./refitRayHierarchy";

const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;
type IRayHierarchy = AutoMovieGeometrySpatialSearchOperations.IRayHierarchy;
const buildRayHierarchy = AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy;

// Bind ray casters to one mesh topology whose vertices move.
// The median split of the initial positions fixes the hierarchy membership.
// Each later position set refits the bounds and corners bottom-up instead of
// repartitioning, so hits match a fresh caster while the partition may
// overlap more under deformation.
// https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/geometry/bvh/BVH_model-inl.h#L942-L1027
export function createMeshRayRefitter(
  mesh: IAutoMovieMesh,
): (positions: readonly number[]) => IAutoMovieDetailedMeshRayCaster {
  const indices: ArrayLike<number> = triangleIndicesOf(
    mesh,
    "Ray casting (complete triangle buffers)",
  );
  const tree: IRayHierarchy = buildRayHierarchy(mesh.positions, indices);
  const length: number = mesh.positions.length;
  const topology: IRayRefitTopology = prepareRayRefitTopology(
    tree,
    length / 3,
    indices,
  );
  return (positions: readonly number[]): IAutoMovieDetailedMeshRayCaster => {
    if (positions.length !== length)
      throw new Error(
        "A ray refit needs the vertex count of its initial mesh.",
      );
    return castRayHierarchy(refitRayHierarchy(topology, positions));
  };
}
