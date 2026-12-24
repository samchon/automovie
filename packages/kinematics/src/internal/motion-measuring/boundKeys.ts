import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { limitMonotoneTangents } from "../motion-path/timing/limitMonotoneTangents";
import type { IMeasureBound } from "./IMeasureBound";
import { boundNumber } from "./boundNumber";
import { cutCurve } from "./cutCurve";

/**
 * A bound that goes through given values as cubics.
 *
 * A key without a rate takes the mean of the slopes beside it, limited so that no piece
 * goes beyond the values at its ends. The first and the last one take none, because the
 * bound keeps its value outside of its keys. Of two keys at one second the later counts. A
 * key whose second never comes is no key.
 */
export function boundKeys(keys: readonly IKnownKey[]): IMeasureBound {
  const known: readonly IKnownKey[] = [
    ...new Map(keys.filter(({ second }) => second > -Infinity && second < Infinity).map((
      key,
    ) => [key.second, key])).values(),
  ].sort((a, b) => a.second - b.second);
  if (known.length < 2) return boundNumber(known[0]?.value ?? Number.NaN);
  const times: readonly number[] = known.map(({ second }) => second);
  const slope = (piece: number): number =>
    (known[piece +
      1]!.value -
      known[piece]!.value) /
      (times[piece +
      1]! -
      times[piece]!);
  const point = (x: number) => ({ x, y: 0, z: 0 });
  const free: readonly number[] = known.map(({ rate }, index) =>
    rate ?? (index === 0 || index === known.length - 1 ? 0 : (slope(index - 1) + slope(index)) / 2),
  );
  const limited = limitMonotoneTangents(
    times,
    known.map(({ value }) => point(value)),
    known.slice(1).map((_, index) => slope(index) === 0),
    free.map(point),
  );
  const rates: readonly number[] = known.map(({ rate }, index) => {
    if (rate !== null) return rate;
    const flat: boolean = (index > 0 && slope(index - 1) === 0) || (index < known.length - 1 && slope(index) === 0);
    return flat ? 0 : limited[index]!.x;
  });
  const coefficients: Float64Array = new Float64Array(4 * (known.length - 1));
  for (const [piece, { value }] of known.slice(0, -1).entries())
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      coefficients, 4 * piece, times[piece + 1]! - times[piece]!, value, rates[piece]!, known[piece + 1]!.value, rates[piece + 1]!,
    );
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar",
    width: 1,
    times: Float64Array.from(times),
    coefficients,
  };
  return { cuts: times, from: (second) => cutCurve(curve, 0, second) };
}

/** One value of a bound at a known second. */
interface IKnownKey {
  readonly second: number;
  readonly value: number;
  readonly rate: number | null;
}
