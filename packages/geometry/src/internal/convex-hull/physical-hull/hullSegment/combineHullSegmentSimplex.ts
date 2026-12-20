import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHullSegmentSimplex } from "./IHullSegmentSimplex";

/**
 * Write a simplex's weighted point.
 *
 * @param simplex The simplex and its barycentric weights.
 * @param out The destination.
 * @returns `out`, holding the weighted sum of the simplex's differences.
 */
export function combineHullSegmentSimplex(
  simplex: IHullSegmentSimplex,
  out: IAutoMovieVector3,
): IAutoMovieVector3 {
  out.x = 0;
  out.y = 0;
  out.z = 0;
  for (let i: number = 0; i < simplex.size; ++i) {
    const w: IAutoMovieVector3 = simplex.vertices[i]!.w;
    const weight: number = simplex.weights[i]!;
    out.x += weight * w.x;
    out.y += weight * w.y;
    out.z += weight * w.z;
  }
  return out;
}
