import type {
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

/** The bounds of a plan at the height 0, wider on every side by a margin. */
export function planBounds(
  points: readonly IAutoMovieVector3[],
  margin: number,
): IAutoMovieWorldBounds {
  const min: IAutoMovieVector3 = { x: Infinity, y: 0, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: 0, z: -Infinity };
  for (const { x, z } of points) {
    min.x = Math.min(min.x, x - margin);
    max.x = Math.max(max.x, x + margin);
    min.z = Math.min(min.z, z - margin);
    max.z = Math.max(max.z, z + margin);
  }
  return { min, max };
}
