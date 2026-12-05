import type { IAutoMovieMesh } from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../../geometry/AutoMovieEngineGeometry";
import type { IAutoMovieMeshCrossingSnapshot } from "./IAutoMovieMeshCrossingSnapshot";
import type { IAutoMovieMeshCrossingTriangle } from "./IAutoMovieMeshCrossingTriangle";
import { readMeshCrossingTriangles } from "./readMeshCrossingTriangles";

/**
 * Snapshot a complete resident layout and build its median hierarchy once.
 *
 * The index layout is copied, so later refits read it after the source mesh
 * changes.
 */
export function prepareMeshCrossingGeometry(
  mesh: IAutoMovieMesh,
): IAutoMovieMeshCrossingSnapshot {
  const indices: readonly number[] = AutoMovieEngineGeometry.triangleIndicesOf(
    mesh,
    "Mesh crossings (complete triangle buffers)",
  ).slice();
  const triangles: IAutoMovieMeshCrossingTriangle[] = readMeshCrossingTriangles(
    mesh.positions,
    indices,
  );
  return {
    positionCount: mesh.positions.length,
    indices,
    triangles,
    hierarchy:
      triangles.length === 0
        ? undefined
        : AutoMovieEngineGeometry.buildMeshQueryHierarchy([...triangles]),
  };
}
