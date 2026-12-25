import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { NEAREST } from "./NEAREST";
import { scalarPieces } from "./scalarPieces";
import { unrollPieces } from "./unrollPieces";

/**
 * The part of a curve of one number between two seconds. Before its first and after its last
 * second it keeps the value that it has there.
 */
export function spanPieces(
  curve: IAutoMovieStagedCurve,
  begin: number,
  end: number,
): IAutoMovieStagedCurve {
  if (curve.repeats !== undefined) {
    const last: number = curve.times.length - 1;
    const curveEnd: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
      curve.times,
      last,
      curve.repeats.count - 1,
    );
    if (
      curve.times[0] === begin &&
      Math.abs(curveEnd - end) <= 4 * Number.EPSILON * Math.max(1, Math.abs(end))
    )
      return curve;
  }
  const { times, coefficients } = unrollPieces(curve);
  const last: number = times.length - 1;
  const knots: readonly number[] = [
    begin,
    ...times.filter((one) => one - begin > NEAREST && end - one > NEAREST),
    end,
  ];
  const cubics: Float64Array = new Float64Array(4 * (knots.length - 1));
  let piece: number = 0;
  for (let index: number = 0; index < knots.length - 1; ++index) {
    const middle: number = (knots[index]! + knots[index + 1]!) / 2;
    if (middle < times[0]!) cubics[4 * index] = coefficients[0]!;
    else if (middle > times[last]!)
      cubics[4 *
        index] =
        AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * (last - 1), times[last]! - times[last - 1]!);
    else {
      while (piece < last - 1 && times[piece + 1]! <= middle) ++piece;
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
        cubics,
        4 * index,
        coefficients,
        4 * piece,
        knots[index]! - times[piece]!,
      );
    }
  }
  return scalarPieces(knots, cubics);
}
