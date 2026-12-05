import type { IAutoMovieMesh } from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../../geometry/AutoMovieEngineGeometry";
import type { IAutoMovieMeshCrossingTriangle } from "./IAutoMovieMeshCrossingTriangle";
import { readMeshCrossingTriangles } from "./readMeshCrossingTriangles";

/** Admit and index one current subject without retaining its buffers. */
export function indexMeshCrossingTriangles(
  mesh: IAutoMovieMesh,
): IAutoMovieMeshCrossingTriangle[] {
  return readMeshCrossingTriangles(
    mesh.positions,
    AutoMovieEngineGeometry.triangleIndicesOf(
      mesh,
      "Mesh crossings (complete triangle buffers)",
    ),
  );
}
