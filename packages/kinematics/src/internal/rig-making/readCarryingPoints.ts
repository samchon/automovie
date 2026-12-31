import { AutoMovieGeometrySheetMeshOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Locate loads and sites on one mesh in its own frame. One query needs
 * only the direct triangle walk. Prepare the mesh at the second query.
 */
export function readCarryingPoints(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array,
): ReturnType<typeof AutoMovieGeometrySheetMeshOperations.prepareCarryingPoints> {
  let first = true;
  let read: ReturnType<typeof AutoMovieGeometrySheetMeshOperations.prepareCarryingPoints> | undefined;
  return (place) => {
    if (first) {
      first = false;
      return AutoMovieGeometrySheetMeshOperations.carryingPoints(points, triangles, place);
    }
    read ??= AutoMovieGeometrySheetMeshOperations.prepareCarryingPoints(points, triangles);
    return read(place);
  };
}
