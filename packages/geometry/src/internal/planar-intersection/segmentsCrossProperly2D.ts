import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";

/**
 * Whether two flattened segments cross at a point interior to both, by exact
 * orientation signs.
 */
export function segmentsCrossProperly2D(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[],
): boolean {
  const [p, q, r, s] = [a, b, c, d].map(
    (point: readonly number[]): AutoMovieVector2Tuple => [point[0]!, point[1]!],
  ) as [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple];
  return (
    orientSolidChart(p, q, r) * orientSolidChart(p, q, s) < 0 &&
    orientSolidChart(r, s, p) * orientSolidChart(r, s, q) < 0
  );
}
