import { AutoMovieGeometryStationHermite } from "../../../geometry/curve/AutoMovieGeometryStationHermite";
import type { IAutoMovieStationHermite } from "../../../geometry/curve/IAutoMovieStationHermite";
import type { IAutoMovieLoftPhaseSource } from "../../../geometry/loft/IAutoMovieLoftPhaseSource";
import { locateSpan } from "../../sorted-search/locateSpan";
import { finiteWeights } from "./finiteWeights";

/**
 * Interpolate the native phase weights at an in-domain station.
 *
 * Throws outside the coordinate domain or for malformed endpoint jets.
 */
export function station(
  source: IAutoMovieLoftPhaseSource.ISource,
  q: number,
  change?: readonly [number, number],
): IAutoMovieLoftPhaseSource.IStation {
  const t: readonly number[] = source.coordinates;
  const n: number = t.length;
  if (
    n < 2 ||
    source.curves.length !== n ||
    !Number.isFinite(q) ||
    q < t[0]! ||
    q > t[n - 1]!
  )
    throw new Error("native phase station has no in-domain coordinate 2-jet");
  const lo: number = locateSpan(t, q);
  const hi: number = lo + 1;
  function endpoint(index: number): IAutoMovieStationHermite.IEnd {
    const slope: readonly number[] = source.slopes[index]!;
    const curvature: readonly number[] = source.curvatures[index]!;
    if (slope.length !== n || curvature.length !== n)
      throw new Error("native phase endpoint has malformed cardinal jets");
    return {
      value: Array.from({ length: n }, (_: unknown, j: number): number =>
        index === j ? 1 : 0,
      ),
      slope,
      curvature,
    };
  }
  const a: IAutoMovieStationHermite.IEnd = endpoint(lo);
  const b: IAutoMovieStationHermite.IEnd = endpoint(hi);
  const span: number = t[hi]! - t[lo]!;
  const raw: number[][] = [0, 1, 2].map((order: number): number[] =>
    AutoMovieGeometryStationHermite.combine(
      a,
      b,
      AutoMovieGeometryStationHermite.weights(
        (q - t[lo]!) / span,
        span,
        order as 0 | 1 | 2,
        true,
      ),
    ),
  );
  const weights: number[][] =
    change === undefined
      ? raw
      : [
          raw[0]!,
          raw[1]!.map((value: number): number => value * change[0]),
          raw[2]!.map(
            (value: number, k: number): number =>
              value * change[0] * change[0] + raw[1]![k]! * change[1],
          ),
        ];
  if (!weights.every(finiteWeights))
    throw new Error(
      "native phase station has no finite interpolation weights",
    );
  return { source, weights };
}
