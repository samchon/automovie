import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Find the point of a loose part that lies nearest to a place.
 *
 * @param points x, y and z of each point, metres.
 * @returns Null for a part without points.
 */
export function nearestLoosePoint(
  points: Float32Array | undefined,
  { x, y, z }: IAutoMovieVector3,
): { readonly index: number; readonly distance: number } | null {
  let index: number = -1;
  let distance: number = Infinity;
  for (let i: number = 0; 3 * i < (points?.length ?? 0); ++i) {
    const away: number = AutoMovieGeometryMath.hypot(
      points![3 * i]! - x,
      points![3 * i + 1]! - y,
      points![3 * i + 2]! - z,
    );
    if (away < distance) [index, distance] = [i, away];
  }
  return index < 0 ? null : { index, distance };
}
