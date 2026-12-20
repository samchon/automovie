import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read the coordinate of an actual signed cardinal vector, or decline.
 */
export function cardinalCoordinate(axis: IAutoMovieVector3): number {
  if (Math.abs(axis.x) === 1 && axis.y === 0 && axis.z === 0) return 0;
  if (axis.x === 0 && Math.abs(axis.y) === 1 && axis.z === 0) return 1;
  if (axis.x === 0 && axis.y === 0 && Math.abs(axis.z) === 1) return 2;
  return -1;
}
