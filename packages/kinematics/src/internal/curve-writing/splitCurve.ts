import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { secondsWithin } from "../schedule-setting/secondsWithin";

/** Give a curve further knots inside it. No value changes. */
export function splitCurve(
  curve: IAutoMovieStagedCurve,
  seconds: Iterable<number>,
): IAutoMovieStagedCurve {
  const { times, width } = curve;
  const knots: readonly number[] = secondsWithin(
    { start: times[0]!, end: times[times.length - 1]! },
    [...times, ...seconds],
  );
  if (knots.length === times.length) return curve;
  const coefficients: Float64Array = new Float64Array(
    4 * width * (knots.length - 1),
  );
  for (let piece: number = 0; piece < knots.length - 1; ++piece) {
    const from: number = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
      times,
      knots[piece]!,
      "right",
    ).piece;
    for (let component: number = 0; component < width; ++component)
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
        coefficients,
        4 * (width * piece + component),
        curve.coefficients,
        4 * (width * from + component),
        knots[piece]! - times[from]!,
      );
  }
  return { ...curve, times: Float64Array.from(knots), coefficients };
}
