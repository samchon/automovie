import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Points as one array, x then y then z by point.
 */
export function flatInteractionMeshPoints(
  points: readonly IAutoMovieVector3[],
): Float64Array {
  return Float64Array.from(
    points.flatMap((p: IAutoMovieVector3): number[] => [p.x, p.y, p.z]),
  );
}
