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
  const first: IAutoMovieStagedCurve = unrollPieces(parts[0]!);
  const times: number[] = [first.times[0]!];
  const coefficients: number[] = [];
  for (let i: number = 0; i < parts.length; ++i) {
    const one: IAutoMovieStagedCurve = i === 0 ? first : unrollPieces(parts[i]!);
    const before: number = times[times.length - 1]!;
    if (one.times[0]! > before) {
      const last: number = coefficients.length - 4;
      const value: number = AutoMovieGeometryCubicPieceOperations.cubicValue(
        Float64Array.from(coefficients.slice(last)),
        0,
        before - times[times.length - 2]!,
      );
      coefficients.push(value, 0, 0, 0);
      times.push(one.times[0]!);
    }
    times.push(...one.times.subarray(1));
    coefficients.push(...one.coefficients);
  }
  return scalarPieces(times, coefficients);
}
