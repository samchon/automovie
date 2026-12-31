import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Share of its size by which a value that does not change may differ through rounding. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -40);

/** Compare the clipped cubic ranges and any terminal jump against rounding. */
export function curveRangeChanges(
  { times, coefficients, terminal, repeats: passes }: IAutoMovieStagedCurve,
  firstPiece: number,
  lastPiece: number,
  start: number,
  end: number,
  repeats: boolean,
  width: number,
): boolean {
  // A phase beginning at the jump sees only the hold. A phase ending
  // there sees only the final piece. Check both values when it straddles
  // the jump, including a constant curve that ends partway through.
  const last = terminal && AutoMovieGeometryCubicPieceOperations.curveKnotSecond(times, times.length - 1, (passes?.count ?? 1) - 1);
  const hold = last !== undefined && start < last && last < end ? terminal : undefined;
  for (let c: number = 0; c < width; ++c) {
    let least: number = hold?.[c] ?? Infinity;
    let greatest: number = hold?.[c] ?? -Infinity;
    for (let piece: number = firstPiece; piece <= lastPiece; ++piece) {
      const begin: number = times[piece]!;
      const length: number = times[piece + 1]! - begin;
      const from: number = repeats
        ? 0
        : Math.min(length, Math.max(0, start - begin));
      const to: number = repeats
        ? length
        : Math.min(length, Math.max(from, end - begin));
      const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
        coefficients,
        4 * (width * piece + c),
        from,
        to,
      );
      if (range.least < least) least = range.least;
      if (range.greatest > greatest) greatest = range.greatest;
      if (
        greatest - least >
        ROUNDING * Math.max(1, Math.abs(least), Math.abs(greatest))
      )
        return true;
    }
  }
  return false;
}
