import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieMesh,
} from "@automovie/interface";

import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { castRayHierarchy } from "./castRayHierarchy";

export function createMeshRayCaster(
  mesh: IAutoMovieMesh,
  strategy: "indexed" | "linear" = "indexed",
): IAutoMovieDetailedMeshRayCaster {
  const indices: number[] = triangleIndicesOf(
    mesh,
    "Ray casting (complete triangle buffers)",
  );
  return castRayHierarchy(
    buildRayHierarchy(mesh.positions, indices, strategy === "linear"),
  );
}
