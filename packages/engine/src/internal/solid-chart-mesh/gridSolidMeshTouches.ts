import type {
  AutoMovieVector2Tuple,
  IAutoMovieSolidMeshConstraints,
} from "@automovie/interface";

import { AutoMovieEngineSolidMeshAuthorities } from "../../geometry/AutoMovieEngineSolidMeshAuthorities";

/*
 * True cuts retain their conservative bound; exactly consumed domain sides do
 * not discard a source grid cell. `candidates` are the indices of the barriers
 * whose station range meets the cell's, in increasing order.
 */
export function gridSolidMeshTouches(
  chart: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  trim: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  candidates: readonly number[],
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  period: number | undefined,
  domainFrom: number,
): boolean {
  for (const index of candidates) {
    const edge: IAutoMovieSolidMeshConstraints.ISegment = trim[index]!;
    const a: Readonly<AutoMovieVector2Tuple> = chart.get(edge.a)!;
    const b: Readonly<AutoMovieVector2Tuple> = chart.get(edge.b)!;
    if (Math.max(a[0], b[0]) < u0 || Math.min(a[0], b[0]) > u1) continue;
    const nearest: number =
      period === undefined ? 0 : Math.round((v0 / 2 + v1 / 2 - a[1]) / period);
    for (const lift of period === undefined
      ? [0]
      : [nearest - 1, nearest, nearest + 1]) {
      const first: number = a[1] + lift * (period ?? 0);
      const last: number = b[1] + (lift + edge.turn) * (period ?? 0);
      if (Math.max(first, last) >= v0 && Math.min(first, last) <= v1)
        if (
          index < domainFrom ||
          !AutoMovieEngineSolidMeshAuthorities.consumedByCell(
            [a[0], first],
            [b[0], last],
            [u0, u1],
            [v0, v1],
          )
        )
          return true;
    }
  }
  return false;
}
