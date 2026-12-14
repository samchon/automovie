import type {
  IAutoMovieFormationBounds,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

/** Whether a surface polygon's XZ extent reaches a formation's XZ extent. */
export function reachesFootprint(
  polygon: IAutoMovieWorldSurface["polygon"],
  bounds: IAutoMovieFormationBounds,
): boolean {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (const point of polygon) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minZ = Math.min(minZ, point.z);
    maxZ = Math.max(maxZ, point.z);
  }
  return (
    minX <= bounds.max.x &&
    maxX >= bounds.min.x &&
    minZ <= bounds.max.z &&
    maxZ >= bounds.min.z
  );
}
