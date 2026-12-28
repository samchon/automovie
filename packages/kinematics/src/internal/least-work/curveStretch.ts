import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveStretch } from "./ICurveStretch";

/**
 * Cut the one piece that a curve follows over an interval, or give `null` when it passes
 * a knot inside.
 *
 * Outside its times a curve stands still.
 */
export function curveStretch(
  curve: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
): ICurveStretch | null {
  const passes: number = curve.repeats?.count ?? 1;
  const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    curve.times,
    start,
    "right",
    passes,
  );
  if (end > start) {
    const last = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
      curve.times,
      end,
      "left",
      passes,
    );
    if (
      last.piece !== spot.piece ||
      last.pass !== spot.pass ||
      last.outside !== spot.outside
    )
      return null;
  }
  const coefficients: Float64Array = new Float64Array(4 * curve.width);
  for (let c: number = 0; c < curve.width; ++c) {
    if (spot.outside && spot.seconds > 0 && curve.terminal) {
      coefficients[4 * c] = curve.terminal[c]! + spot.pass * (curve.repeats?.rise[c] ?? 0);
      continue;
    }
    AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
      coefficients,
      4 * c,
      curve.coefficients,
      4 * (curve.width * spot.piece + c),
      spot.seconds,
    );
    if (spot.outside) coefficients.fill(0, 4 * c + 1, 4 * c + 4);
    coefficients[4 * c]! += spot.pass * (curve.repeats?.rise[c] ?? 0);
  }
  return { coefficients, seconds: end - start };
}
