import type { IAutoMovieVector3 } from "@automovie/interface";

/** Prepare a point's XZ cross product against the edge from `o` to `a`. */
export function prepareHullSide(
  o: IAutoMovieVector3,
  a: IAutoMovieVector3,
): (b: IAutoMovieVector3) => number {
  const dx: number = a.x - o.x;
  const dz: number = a.z - o.z;
  return (b: IAutoMovieVector3): number =>
    dx * (b.z - o.z) - dz * (b.x - o.x);
}
