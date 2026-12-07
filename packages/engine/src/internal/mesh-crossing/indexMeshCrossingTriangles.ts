import type { IAutoMovieMesh } from "@automovie/interface";

import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { IMeshCrossingTriangle } from "./IMeshCrossingTriangle";
import { readMeshCrossingTriangles } from "./readMeshCrossingTriangles";

/** Admit and index one current subject without retaining its buffers. */
export function indexMeshCrossingTriangles(
  mesh: IAutoMovieMesh,
): IMeshCrossingTriangle[] {
  return readMeshCrossingTriangles(
    mesh.positions,
    triangleIndicesOf(
      mesh,
      "Mesh crossings (complete triangle buffers)",
    ),
  );
}
