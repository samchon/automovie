import type { IAutoMovieQuadraticRow } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ConstructionContactPortVec2 } from "./ConstructionContactPortVec2";
import { constructionContactPortCross } from "./constructionContactPortCross";
import { hypotBinary64 } from "../binary64/binary64Operations";

/** The largest common inward offset of the chart polygon's edge half-planes. */
export function constructionContactPortChartPole(
  chart: readonly ConstructionContactPortVec2[],
): ConstructionContactPortVec2 | null {
  const origin: ConstructionContactPortVec2 = chart.reduce(
    ([x, y], p): ConstructionContactPortVec2 => [
      x + p[0] / chart.length,
      y + p[1] / chart.length,
    ],
    [0, 0],
  );
  const ring: ConstructionContactPortVec2[] = chart.map(
    ([x, y]): ConstructionContactPortVec2 => [x - origin[0], y - origin[1]],
  );
  const area: number = ring.reduce(
    (sum, p, i): number => sum + constructionContactPortCross(p, ring[(i + 1) % ring.length]!),
    0,
  );
  if (area === 0) return null;
  if (area < 0) ring.reverse();
  const indices: number[] = [0, 1, 2];
  const rows: IAutoMovieQuadraticRow[] = [];
  for (const [i, [x, y]] of ring.entries()) {
    const [nextX, nextY]: ConstructionContactPortVec2 = ring[(i +
      1) %
      ring.length]!;
    const length: number = hypotBinary64(nextX - x, nextY - y);
    if (length === 0) continue;
    const nx: number = (y - nextY) / length;
    const ny: number = (nextX - x) / length;
    rows.push({
      indices,
      weights: [nx, ny, -1],
      lower: nx * x + ny * y,
      upper: null,
    });
  }
  const fit = AutoMovieGeometryMath.solveQuadraticProgram({
    diagonal: [0, 0, 0],
    linear: [0, 0, -1],
    rows,
  });
  return fit.status === 1 && fit.maximumViolation <= 1e-6 && fit.primal[2]! > 0
    ? [fit.primal[0]! + origin[0], fit.primal[1]! + origin[1]]
    : null;
}
