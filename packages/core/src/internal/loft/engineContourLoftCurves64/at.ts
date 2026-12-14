import type {
  AutoMovieVector3Tuple,
  IAutoMovieContourLoftCurves64,
} from "@automovie/interface";

import { add } from "../../curve/engineCurveMath64/add";
import { scale } from "../../curve/engineCurveMath64/scale";
import { sub } from "../../curve/engineCurveMath64/sub";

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
  return add(
    c.points[lo],
    scale(sub(c.points[(lo + 1) % c.points.length], c.points[lo]), t),
  );
}
