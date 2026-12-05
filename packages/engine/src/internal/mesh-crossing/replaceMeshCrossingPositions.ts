import { AutoMovieEngineGeometry } from "../../geometry/AutoMovieEngineGeometry";
import type { IAutoMovieMeshCrossingSnapshot } from "./IAutoMovieMeshCrossingSnapshot";
import type { IAutoMovieMeshCrossingTriangle } from "./IAutoMovieMeshCrossingTriangle";
import { readMeshCrossingTriangles } from "./readMeshCrossingTriangles";

/**
 * Snapshot new positions against a prepared index layout and refit its
 * hierarchy without rebuilding it.
 *
 * A different scalar count refuses. The source and earlier snapshots stay
 * usable.
 */
 */
export function replaceMeshCrossingPositions(
  source: IAutoMovieMeshCrossingSnapshot,
  positions: readonly number[],
): IAutoMovieMeshCrossingSnapshot {
  if (positions.length !== source.positionCount)
    throw new Error(
      "Mesh crossing refit needs the original XYZ position cardinality.",
    );
  const triangles: IAutoMovieMeshCrossingTriangle[] = readMeshCrossingTriangles(
    positions,
    source.indices,
  );
  return {
    positionCount: source.positionCount,
    indices: source.indices,
    triangles,
    hierarchy:
      source.hierarchy === undefined
        ? undefined
        : AutoMovieEngineGeometry.refitMeshQueryHierarchy(
            source.hierarchy,
            (
              triangle: IAutoMovieMeshCrossingTriangle,
            ): IAutoMovieMeshCrossingTriangle => triangles[triangle.ordinal]!,
          ),
  };
}
