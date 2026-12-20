import type { IAutoMovieVector3 } from "@automovie/interface";

/** Add two vectors component by component. */
export function add(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}
