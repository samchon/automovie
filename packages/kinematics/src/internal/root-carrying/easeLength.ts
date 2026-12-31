import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Write how the length of the four numbers of a cut attitude goes back to one.
 *
 * A cut inside of a cubic leaves numbers of another length, which turn nothing. A new curve goes on from that
 * length and from its rate, and the length runs out by one cubic.
 *
 * @param attitude The curve up to the cut.
 * @param span From the cut to the next bend. The length has run out there at the latest.
 * @param most Greatest length that the rate at the cut may add on the way.
 * @returns A curve of one number, or `null` where the length is one and stays.
 */
export function easeLength(
  attitude: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
  most: number,
): IAutoMovieStagedCurve | null {
  const values: Float64Array = new Float64Array(4);
  const rates: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, start, "left", values, rates, 0);
  const length: number = Math.sqrt(values.reduce((sum, x) => sum + x * x, 0));
  const rate: number = values.reduce((sum, x, i) => sum + x * rates[i]!, 0) / length;
  if (length === 1 && rate === 0) return null;
  // A rate at one end adds at most 4/27 of itself times the seconds.
  const seconds: number = rate === 0
    ? end - start
    : Math.min(end - start, (27 * most) / (4 * Math.abs(rate)));
  const coefficients: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 0, seconds, length, rate, 1, 0);
  return { kind: "scalar", width: 1, times: Float64Array.of(start, start + seconds), coefficients };
}
