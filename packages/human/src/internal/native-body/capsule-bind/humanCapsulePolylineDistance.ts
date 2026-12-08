import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Compute the exact Euclidean distance from a point `p` to a piecewise-linear
 * skeletal polyline (capsule medial axis).
 *
 * Mathematical basis (`Derived`):
 * - Minimizes `||p - (a_i + t e_i)||_2` over `t in [0, 1]` on each segment
 *   `[a_i, b_i]` with `e_i = b_i - a_i`, guarding degenerate zero-length
 *   segments by collapsing to endpoint distance `||p - a_i||_2`.
 */
export function humanCapsulePolylineDistance(
  p: AutoMovieVector3Tuple,
  points: readonly AutoMovieVector3Tuple[],
): number {
  if (points.length < 2)
    throw new Error("capsule polyline requires at least two points");
  let least: number = Infinity;
  for (let i: number = 1; i < points.length; ++i) {
    const a: AutoMovieVector3Tuple = points[i - 1]!;
    const e: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
      points[i]!,
      a,
    );
    const ee: number = AutoMovieEngineSolidVector.dot(e, e);
    const pa: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(p, a);
    const t: number =
      ee === 0
        ? 0
        : Math.max(0, Math.min(1, AutoMovieEngineSolidVector.dot(pa, e) / ee));
    least = Math.min(
      least,
      Math.hypot(
        ...AutoMovieEngineSolidVector.sub(
          pa,
          AutoMovieEngineSolidVector.scale(e, t),
        ),
      ),
    );
  }
  return least;
}
