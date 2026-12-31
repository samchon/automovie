import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";

/** Read the point at an arc length on one located span of a closed polyline. */
export function readCurveSpan(
  { points, cumulative }: IAutoMovieContourLoftCurves64.ICurve,
  span: number,
  target: number,
): AutoMovieVector3Tuple {
  const start: number = cumulative[span]!;
  const width: number = cumulative[span + 1]! - start;
  const t: number = width > 0 ? (target - start) / width : 0;
  const p: AutoMovieVector3Tuple = points[span]!;
  const q: AutoMovieVector3Tuple = points[span + 1 === points.length ? 0 : span + 1]!;
  return [
    p[0] + (q[0] - p[0]) * t,
    p[1] + (q[1] - p[1]) * t,
    p[2] + (q[2] - p[2]) * t,
  ];
}
