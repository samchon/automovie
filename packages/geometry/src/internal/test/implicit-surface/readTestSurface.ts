import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { closestTriangleDistanceSquaredOracle } from "../engine/closestTriangleDistanceSquaredOracle";

/**
 * Nearest and signed distance of a triangle surface at a point, read from every
 * triangle. The surface may be open. The sign is 1 - 2 w of the winding number w,
 * which is 1 within a closed surface whose triangles turn outward, kept from -1 to
 * 1 as `prepareRegionSurface` keeps it.
 *
 * @reference The solid angle of a plane triangle, A. Van Oosterom and
 * J. Strackee (1983), IEEE Transactions on Biomedical Engineering BME-30(2),
 * https://doi.org/10.1109/TBME.1983.325207
 */
export function readTestSurface(
  positions: readonly number[],
  indices: readonly number[],
  point: AutoMovieVector3Tuple,
): { distance: number; nearest: number } {
  let angle: number = 0;
  let squared: number = Infinity;
  for (let t: number = 0; t < indices.length; t += 3) {
    const corner = (k: number): AutoMovieVector3Tuple => {
      const at: number = 3 * indices[t + k]!;
      return [positions[at]!, positions[at + 1]!, positions[at + 2]!];
    };
    const seen = (k: number): AutoMovieVector3Tuple => {
      const at: AutoMovieVector3Tuple = corner(k);
      return [at[0] - point[0], at[1] - point[1], at[2] - point[2]];
    };
    squared = Math.min(squared, closestTriangleDistanceSquaredOracle(point, corner(0), corner(1), corner(2)));
    const [a, b, c]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [seen(0), seen(1), seen(2)];
    const [la, lb, lc]: [number, number, number] = [Math.hypot(...a), Math.hypot(...b), Math.hypot(...c)];
    const volume: number =
      a[0] * (b[1] * c[2] - b[2] * c[1]) +
      a[1] * (b[2] * c[0] - b[0] * c[2]) +
      a[2] * (b[0] * c[1] - b[1] * c[0]);
    angle += 2 * Math.atan2(volume, la * lb * lc + dot(a, b) * lc + dot(b, c) * la + dot(c, a) * lb);
  }
  const nearest: number = Math.sqrt(squared);
  const scale: number = Math.max(-1, Math.min(1, 1 - angle / (2 * Math.PI)));
  return { distance: scale * nearest, nearest };
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
