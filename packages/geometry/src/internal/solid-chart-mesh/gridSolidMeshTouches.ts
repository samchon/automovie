import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidMeshAuthorities } from "../../geometry/solid/AutoMovieGeometrySolidMeshAuthorities";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";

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
  const stride: number = period ?? 0;
  const midV: number = v0 / 2 + v1 / 2;
  for (let c: number = 0; c < candidates.length; ++c) {
    const index: number = candidates[c]!;
    const edge: IAutoMovieSolidMeshConstraints.ISegment = trim[index]!;
    const a: Readonly<AutoMovieVector2Tuple> = chart.get(edge.a)!;
    const b: Readonly<AutoMovieVector2Tuple> = chart.get(edge.b)!;
    const au: number = a[0];
    const bu: number = b[0];
    const uMax: number = au > bu ? au : bu;
    const uMin: number = au < bu ? au : bu;
    if (uMax < u0 || uMin > u1) continue;
    const av: number = a[1];
    const bv: number = b[1];
    const liftStart: number =
      period === undefined ? 0 : Math.round((midV - av) / period) - 1;
    const liftEnd: number = period === undefined ? 0 : liftStart + 2;
    for (let lift: number = liftStart; lift <= liftEnd; ++lift) {
      const first: number = av + lift * stride;
      const last: number = bv + (lift + edge.turn) * stride;
      const vMax: number = first > last ? first : last;
      const vMin: number = first < last ? first : last;
      if (vMax >= v0 && vMin <= v1)
        if (
          index < domainFrom ||
          !AutoMovieGeometrySolidMeshAuthorities.consumedByCell(
            [au, first],
            [bu, last],
            [u0, u1],
            [v0, v1],
          )
        )
          return true;
    }
  }
  return false;
}
