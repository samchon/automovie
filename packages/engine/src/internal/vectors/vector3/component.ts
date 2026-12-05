import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read a component by axis index.
 *
 * Index 0 reads X, 1 reads Y, and any other index reads Z.
 */
export function component(a: IAutoMovieVector3, axis: number): number {
  return axis === 0 ? a.x : axis === 1 ? a.y : a.z;
}
