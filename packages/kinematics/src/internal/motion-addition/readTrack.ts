import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { constantPieces } from "./constantPieces";
import { scalarPieces } from "./scalarPieces";
import { spanPieces } from "./spanPieces";
import { unrollPieces } from "./unrollPieces";

/**
 * One coordinate of a movement as one curve over all seconds of its body. Between two parts of
 * the movement it keeps its value. `null` when no part of it lasts.
 */
export function readTrack(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  coordinate: number,
): IAutoMovieStagedCurve | null {
  const parts: readonly IAutoMovieStagedCurve[] = pieces
    .filter((one) => one.body === body && one.interval.start < one.interval.end)
    .sort((a, b) => a.interval.start - b.interval.start)
    .map(({ interval: { start, end }, coordinates, still }) => {
      const curve: IAutoMovieStagedCurve | null = coordinates[coordinate]!;
      return curve ? spanPieces(curve, start, end) : constantPieces(still[coordinate]!, start, end);
    });
  if (parts.length < 2) return parts[0] ?? null;
  const unrolled: IAutoMovieStagedCurve[] = new Array(parts.length);
  for (let i: number = 0; i < parts.length; ++i)
    unrolled[i] = unrollPieces(parts[i]!);
  let totalPieces: number = unrolled[0]!.times.length - 1;
  for (let i: number = 1; i < unrolled.length; ++i) {
    const prev: IAutoMovieStagedCurve = unrolled[i - 1]!;
    const curr: IAutoMovieStagedCurve = unrolled[i]!;
    if (curr.times[0]! > prev.times[prev.times.length - 1]!) ++totalPieces;
    totalPieces += curr.times.length - 1;
  }
  const times: Float64Array = new Float64Array(totalPieces + 1);
  const coefficients: Float64Array = new Float64Array(4 * totalPieces);
  times[0] = unrolled[0]!.times[0]!;
  let writtenPieces: number = 0;
  for (let i: number = 0; i < unrolled.length; ++i) {
    const one: IAutoMovieStagedCurve = unrolled[i]!;
    const before: number = times[writtenPieces]!;
    if (i > 0 && one.times[0]! > before) {
      const value: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
        coefficients,
        4 * (writtenPieces - 1),
        before - times[writtenPieces - 1]!,
      );
      const base: number = 4 * writtenPieces;
      coefficients[base] = value;
      coefficients[base + 1] = 0;
      coefficients[base + 2] = 0;
      coefficients[base + 3] = 0;
      ++writtenPieces;
      times[writtenPieces] = one.times[0]!;
    }
    const pieceCount: number = one.times.length - 1;
    times.set(one.times.subarray(1), writtenPieces + 1);
    coefficients.set(one.coefficients, 4 * writtenPieces);
    writtenPieces += pieceCount;
  }
  return scalarPieces(times, coefficients);
}
