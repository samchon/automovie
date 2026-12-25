import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

export function flattenQuadratic(
  start: Readonly<AutoMovieVector2Tuple>,
  control: Readonly<AutoMovieVector2Tuple>,
  end: Readonly<AutoMovieVector2Tuple>,
  tolerance: number,
): AutoMovieVector2Tuple[] {
  if (!Number.isFinite(tolerance) || tolerance <= 0)
    throw new Error(
      `Curve flattening tolerance must be positive, not ${tolerance}`,
    );
  const bend: number = hypotBinary64(
    start[0] - 2 * control[0] + end[0],
    start[1] - 2 * control[1] + end[1],
  );
  const steps: number = Math.max(
    1,
    Math.ceil(Math.sqrt(bend / (4 * tolerance))),
  );
  const points: AutoMovieVector2Tuple[] = [[start[0], start[1]]];
  for (let step: number = 1; step < steps; ++step) {
    const t: number = step / steps;
    const u: number = 1 - t;
    points.push([
      u * u * start[0] + 2 * t * u * control[0] + t * t * end[0],
      u * u * start[1] + 2 * t * u * control[1] + t * t * end[1],
    ]);
  }
  points.push([end[0], end[1]]);
  return points;
}
