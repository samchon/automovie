import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Compute twice the signed vector area of a closed 3D polygon by Newell's
 * method, returning `[0, 0, 0]` for fewer than three vertices.
 *
 * @reference [Tampieri, Graphics Gems III (1992)](https://doi.org/10.1016/B978-0-08-050755-2.50053-1): Newell's method for computing the plane equation of a polygon
 */
export function newellPolygonVector(
  points: readonly AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  for (let i: number = 0; i < points.length; ++i) {
    const p: AutoMovieVector3Tuple = points[i]!;
    const q: AutoMovieVector3Tuple = points[(i + 1) % points.length]!;
    out[0] += (p[1] - q[1]) * (p[2] + q[2]);
    out[1] += (p[2] - q[2]) * (p[0] + q[0]);
    out[2] += (p[0] - q[0]) * (p[1] + q[1]);
  }
  return out;
}
