import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * Find the first second at which a vector that follows a curve is longer than a bound, or `null`.
 *
 * The greatest value of each component over a part bounds the length there, so a part that stays below
 * is left at once. Any other part is halved until it is as short as the tolerance.
 *
 * @param curve A curve without repeats.
 * @param tolerance Seconds.
 */
export function findFirstOver(
  { width, times, coefficients }: Pick<IAutoMovieStagedCurve, "width" | "times" | "coefficients">,
  most: number,
  { start, end }: IAutoMovieMotionInterval,
  tolerance: number,
): number | null {
  for (let piece: number = 0; piece + 1 < times.length; ++piece) {
    const [low, high]: [number, number] = [
      Math.max(start, times[piece]!),
      Math.min(end, times[piece + 1]!),
    ];
    const found: number | null = low < high ? search(piece, low, high) : null;
    if (found !== null) return found;
  }
  return null;

  function search(piece: number, low: number, high: number): number | null {
    if (boundOf(piece, low, low) > most) return low;
    if (boundOf(piece, low, high) <= most) return null;
    if (high - low <= tolerance)
      return boundOf(piece, high, high) > most ? high : null;
    const middle: number = (low + high) / 2;
    return search(piece, low, middle) ?? search(piece, middle, high);
  }

  /** A length that the vector does not pass in a part. At a single second it is the length itself. */
  function boundOf(piece: number, low: number, high: number): number {
    const begin: number = times[piece]!;
    let sum: number = 0;
    for (let component: number = 0; component < width; ++component) {
      const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(
        coefficients,
        4 * (width * piece + component),
        low - begin,
        high - begin,
      );
      sum += Math.max(least * least, greatest * greatest);
    }
    return Math.sqrt(sum);
  }
}
