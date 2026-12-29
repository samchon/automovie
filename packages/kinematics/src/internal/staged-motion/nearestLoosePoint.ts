import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Find the point of a loose part nearest to a world position.
 *
 * @param points Packed x, y, z world coordinates in metres.
 * @returns Nearest point index and Euclidean distance in metres, or `null` when empty.
 */
export function nearestLoosePoint(
  points: Float32Array | undefined,
  { x, y, z }: IAutoMovieVector3,
): { readonly index: number; readonly distance: number } | null {
  if (!points?.length) return null;
  let index = -1;
  let best = Infinity;
  for (let i = 0; i + 2 < points.length; i += 3) {
    const a = points[i]! - x;
    if (Math.abs(a) >= best) continue;
    const b = points[i + 1]! - y;
    if (Math.abs(b) >= best) continue;
    const c = points[i + 2]! - z;
    if (Math.abs(c) >= best) continue;
    // Distinct squares can round to the same distance. Keep the first such point.
    const away = AutoMovieGeometryMath.hypot(a, b, c);
    if (away < best) {
      index = i / 3;
      best = away;
      if (best === 0) break;
    }
  }
  return index < 0 ? null : { index, distance: best };
}
