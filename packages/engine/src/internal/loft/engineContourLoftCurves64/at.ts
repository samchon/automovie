import type { AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64 } from "@automovie/interface";
import { addContourLoftVector, scaleContourLoftVector, subtractContourLoftVector } from "../AutoMovieContourLoftCurves64Data";

/**
 * Read the point at a phase along a closed polyline, by arc length.
 *
 * The phase wraps into `[0, 1)`.
 */
export function at(
  c: IAutoMovieContourLoftCurves64.ICurve,
  phase: number,
): AutoMovieVector3Tuple {
  const target: number = (((phase % 1) + 1) % 1) * c.length;
  let lo: number = 0,
    hi: number = c.points.length;
  while (hi - lo > 1) {
    const mid: number = (lo + hi) >> 1;
    if (c.cumulative[mid] <= target) lo = mid;
    else hi = mid;
  }
  const width: number = c.cumulative[lo + 1] - c.cumulative[lo];
  const t: number = width > 0 ? (target - c.cumulative[lo]) / width : 0;
  return addContourLoftVector(
    c.points[lo],
    scaleContourLoftVector(
      subtractContourLoftVector(
        c.points[(lo + 1) % c.points.length],
        c.points[lo],
      ),
      t,
    ),
  );
}
