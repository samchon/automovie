import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { sumPieces } from "../motion-addition/sumPieces";

/**
 * The greatest sum of several numbers over time within an interval, and its first second.
 *
 * Between two knots of any of them the sum is one cubic, so it is greatest at an end of a
 * piece or where its rate is 0. No second is tried out.
 *
 * @param curves The numbers, all from the begin of the interval to its end or beyond.
 */
export function greatestSum(
  curves: readonly IAutoMovieStagedCurve[],
  { start, end }: IAutoMovieMotionInterval,
): { readonly sum: number; readonly second: number } {
  const { times, coefficients }: IAutoMovieStagedCurve = sumPieces(curves, [
    start,
    end,
  ]);
  let greatest: { readonly sum: number; readonly second: number } = {
    sum: -Infinity,
    second: start,
  };
  for (
    let piece: number = 0;
    piece < times.length - 1 && times[piece] <= end;
    ++piece
  ) {
    const { greatest: sum, greatestAt }: AutoMovieGeometryCubicPieceOperations.ICubicRange =
      AutoMovieGeometryCubicPieceOperations.cubicRange(
        coefficients,
        4 * piece,
        0,
        Math.min(end, times[piece + 1]) - times[piece],
      );
    if (sum > greatest.sum)
      greatest = { sum, second: times[piece] + greatestAt };
  }
  return greatest;
}
