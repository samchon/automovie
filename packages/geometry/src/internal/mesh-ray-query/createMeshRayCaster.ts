import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieMesh,
} from "@automovie/interface";

import * as AutoMovieGeometryMeshTopologyOperations from "../../operations/AutoMovieGeometryMeshTopologyOperations";
import * as AutoMovieGeometrySpatialSearchOperations from "../../operations/AutoMovieGeometrySpatialSearchOperations";
import { castRayHierarchy } from "./castRayHierarchy";

const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;
const buildRayHierarchy = AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy;

export function createMeshRayCaster(
  mesh: IAutoMovieMesh,
  strategy: "indexed" | "linear" = "indexed",
): IAutoMovieDetailedMeshRayCaster {
  const indices: ArrayLike<number> = triangleIndicesOf(
    mesh,
    "Ray casting (complete triangle buffers)",
  );
  return castRayHierarchy(
    buildRayHierarchy(mesh.positions, indices, strategy === "linear"),
  );
}
