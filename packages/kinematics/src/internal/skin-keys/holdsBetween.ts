import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Whether the pieces of a scalar curve show that it keeps one value at every instant between two seconds.
 *
 * Equal readings prove nothing, because the curve can leave the value and be back between them. A curve that
 * repeats has to keep the value in all of its pieces.
 *
 * @param value What the curve gives at both seconds.
 */
export function holdsBetween(
  { times, coefficients, repeats }: IAutoMovieStagedCurve,
  start: number,
  end: number,
  value: number,
): boolean {
  if (repeats !== undefined && repeats.rise[0] !== 0) return false;
  // Successive stops on a long curve should not rescan all earlier pieces.
  const first = repeats === undefined && start >= times[1]!
    ? AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, start, "right").piece
    : 0;
  for (let piece = first; piece < times.length - 1; ++piece) {
    if (repeats === undefined) {
      if (times[piece]! >= end) break;
      if (times[piece + 1]! <= start) continue;
    }
    const at: number = 4 * piece;
    if (coefficients[at] !== value || coefficients[at + 1] !== 0 || coefficients[at + 2] !== 0 ||
      coefficients[at + 3] !== 0)
      return false;
  }
  return true;
}
