import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICurveStretch } from "./ICurveStretch";
import type { IFrameRates } from "./IFrameRates";
import { attitudeVariation } from "./attitudeVariation";
import { curveStretch } from "./curveStretch";
import { curveVariation } from "./curveVariation";

/**
 * Bound a place and an attitude that follow curves of their own in the world, or give `null`
 * when one of them passes a knot inside the interval.
 *
 * What has no curve stays at the origin or unturned.
 *
 * @param from Place from which places are measured.
 */
export function curveRates(
  place: IAutoMovieStagedCurve | null,
  attitude: IAutoMovieStagedCurve | null,
  from: IAutoMovieVector3,
  interval: IAutoMovieMotionInterval,
): IFrameRates | null {
  const there: ICurveStretch | null = place === null
    ? { coefficients: new Float64Array(12), seconds: 0 }
    : curveStretch(place, interval);
  const turned: ICurveStretch | null = attitude === null
    ? null
    : curveStretch(attitude, interval);
  if (there === null || (attitude !== null && turned === null)) return null;
  const coefficients: Float64Array = there.coefficients.slice();
  [from.x, from.y, from.z].forEach((value: number, axis: number): void => {
    coefficients[4 * axis]! -= value;
  });
  return {
    place: curveVariation({ coefficients, seconds: there.seconds }),
    turn: turned === null
      ? Float64Array.of(1, 0, 0, 0, 0)
      : attitudeVariation(turned),
  };
}
