import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read one component by its axis index.
 *
 * @param a The vector.
 * @param axis 0 for X, 1 for Y; any other index reads Z.
 * @returns The component.
 */
export function component(a: IAutoMovieVector3, axis: number): number {
  return axis === 0 ? a.x : axis === 1 ? a.y : a.z;
}
