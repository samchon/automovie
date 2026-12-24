import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";

/** Read a curve at a second as seen from one side. */
export function readKnot(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): ICurveKnot {
  const value: Float64Array = new Float64Array(curve.width);
  const rate: Float64Array = new Float64Array(curve.width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    curve,
    second,
    side,
    value,
    rate,
  );
  return { second, value: Array.from(value), rate: Array.from(rate) };
}
