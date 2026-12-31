import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveStretch } from "./ICurveStretch";
import type { INumberRates } from "./INumberRates";
import { curveStretch } from "./curveStretch";
import { curveVariation } from "./curveVariation";

/**
 * Bound one number over a part, or give `null` where its curve has a knot inside.
 *
 * @param curve A curve of one number, or `null` where it stands.
 * @param still Its value where it stands.
 */
export function numberRates(
  curve: IAutoMovieStagedCurve | null,
  still: number,
  part: IAutoMovieMotionInterval,
): INumberRates | null {
  if (curve === null)
    return {
      begin: still,
      least: still,
      greatest: still,
      rates: Float64Array.of(Math.abs(still), 0, 0, 0, 0),
    };
  const stretch: ICurveStretch | null = curveStretch(curve, part);
  if (stretch === null) return null;
  const { coefficients, seconds } = stretch;
  const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 0, 0, seconds);
  return { begin: coefficients[0]!, least, greatest, rates: curveVariation(stretch) };
}
