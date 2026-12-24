import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import { limitMonotoneTangents } from "../motion-path/timing/limitMonotoneTangents";
import { constantPieces } from "./constantPieces";
import { scalarPieces } from "./scalarPieces";
import { spanPieces } from "./spanPieces";

/**
 * Write a number that is fixed or keyed as pieces between two seconds, exactly.
 *
 * A key without a rate takes the mean of the slopes beside it, limited so that no piece goes
 * beyond the values at its ends. The first and the last one take none, because the number keeps
 * its value outside of its keys. Of two keys at one second the later counts. A key whose second
 * never comes is no key.
 *
 * @param seconds The second of each key, not a number for one that never comes.
 * @returns `null` when no key ever comes, so that nothing states the number.
 */
export function writeKeys(
  scalar: AutoMovieKinematicsNumberWriting.IProps["scalar"],
  seconds: readonly number[],
  begin: number,
  end: number,
): IAutoMovieStagedCurve | null {
  if (typeof scalar === "number") return constantPieces(scalar, begin, end);
  const known: readonly IKnownKey[] = [
    ...new Map(scalar.keys.flatMap((
      { value, rate },
      index,
    ): readonly (readonly [number, IKnownKey])[] => {
      const second: number = seconds[index]!;
      return second > -Infinity && second < Infinity ? [[second, { second, value, rate: rate ?? null }]] : [];
    })).values(),
  ].sort((a, b) => a.second - b.second);
  if (known.length === 0) return null;
  if (known.length === 1) return constantPieces(known[0]!.value, begin, end);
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
      coefficients, 4 * piece, times[piece + 1]! - times[piece]!, known[piece]!.value, rates[piece]!, known[piece + 1]!.value, rates[piece + 1]!,
    );
  return spanPieces(scalarPieces(times, coefficients), begin, end);
}

/** One key at a second that comes. */
interface IKnownKey {
  readonly second: number;
  readonly value: number;
  readonly rate: number | null;
}
