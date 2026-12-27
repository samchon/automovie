import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { keyedWay } from "../least-work/keyedWay";
import { limitMonotoneTangents } from "../motion-path/timing/limitMonotoneTangents";
import { scalarPieces } from "./scalarPieces";

/**
 * Lay a number that is given at some seconds as cubics between its first and its last key.
 *
 * A keyed movement uses the rates of its laid base, starting at rest unless stated.
 * For an added amount a key without a rate takes the mean of the slopes beside it, limited so that no piece goes
 * beyond the values at its ends. The first and the last one take none, because the number keeps
 * its value outside of its keys. Of two keys at one second the later counts. A key whose second
 * never comes is no key.
 *
 * @returns The value alone where one key counts, and `null` where none does.
 *
 * @reference [F. N. Fritsch and R. E. Carlson, Monotone Piecewise Cubic Interpolation, SIAM J. Numer. Anal. 17(2):238–246 (1980)](https://doi.org/10.1137/0717021): shape-preserving monotone cubic Hermite interpolation via tangent limiting.
 */
export function curveOfKeys(
  keys: readonly ITimedKey[],
  pace: "scalar" | "keyed" = "scalar",
): IAutoMovieStagedCurve | number | null {
  const known: readonly ITimedKey[] = [
    ...new Map(
      keys
        .filter(({ second }) => second > -Infinity && second < Infinity)
        .map((key) => [key.second, key]),
    ).values(),
  ].sort((a, b) => a.second - b.second);
  if (known.length < 2) return known[0]?.value ?? null;
  if (pace === "keyed")
    return keyedWay("scalar", known.map(({ second, value, rate }) => ({
      second, value: [value], rate: rate === null ? null : [rate],
    })), [0]).way;
  const last: number = known.length - 1;
  const times: readonly number[] = known.map(({ second }) => second);
  const slopes: readonly number[] = known.slice(1).map(
    ({ second, value }, piece) => (value - known[piece]!.value) / (second - times[piece]!),
  );
  const point = (x: number): IAutoMovieVector3 => ({ x, y: 0, z: 0 });
  const limited: readonly IAutoMovieVector3[] = limitMonotoneTangents(
    times,
    known.map(({ value }) => point(value)),
    slopes.map((slope) => slope === 0),
    known.map(({ rate }, index) =>
      point(
        rate ?? (index === 0 || index === last ? 0 : (slopes[index - 1]! + slopes[index]!) / 2),
      ),
    ),
  );
  const rates: readonly number[] = known.map(({ rate }, index) =>
    rate ?? (slopes[index - 1] === 0 || slopes[index] === 0 ? 0 : limited[index]!.x));
  const coefficients: Float64Array = new Float64Array(4 * last);
  for (let piece: number = 0; piece < last; ++piece)
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      coefficients,
      4 * piece,
      times[piece + 1]! - times[piece]!,
      known[piece]!.value,
      rates[piece]!,
      known[piece + 1]!.value,
      rates[piece + 1]!,
    );
  return scalarPieces(times, coefficients);
}

/** One given value at its second. */
interface ITimedKey {
  /** `Infinity` for a key that never comes. */
  readonly second: number;
  readonly value: number;

  /** Rate per second, or `null` for the one that the keys beside it give. */
  readonly rate: number | null;
}
