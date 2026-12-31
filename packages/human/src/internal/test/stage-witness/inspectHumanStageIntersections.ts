import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type { IAutoMovieMeshCrossing } from "@automovie/interface";

/**
 * Count strict piercings and coplanar overlaps. Supplying the correspondence
 * prevents welding distinct margins when they happen to touch in this pose.
 */
export function inspectHumanStageIntersections(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  physicalVertexOf: Int32Array,
): readonly IAutoMovieMeshCrossing[] {
  if (indices.length < 6) return [];
  const inspect = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions: Array.from(positions),
    indices: Array.from(indices),
    physicalVertices: {
      sources: [{ domain: "construction", id: 0, count: physicalVertexOf.length }],
      vertices: Array.from(physicalVertexOf),
    },
    normals: null,
    uvs: null,
    skin: null,
  });
  return inspect(positions).crossings;
}
