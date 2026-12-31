import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICurveStretch } from "../least-work/ICurveStretch";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveStretch } from "../least-work/curveStretch";
import { curveVariation } from "../least-work/curveVariation";
import type { RateBound } from "../mass-movement/RateBound";

/** Bound what `readFrameCurves` reads over a part, in the axes in which the curves are stated. */
export function boundFrameCurves(
  place: IAutoMovieStagedCurve,
  attitude: IAutoMovieStagedCurve | null,
  part: IAutoMovieMotionInterval,
): RateBound {
  const moves: ICurveStretch | null = curveStretch(place, part);
  const turns: ICurveStretch | null = attitude && curveStretch(attitude, part);
  if (moves === null || (attitude !== null && turns === null)) return "shorter";
  const turn: Float64Array = turns === null ? Float64Array.of(1, 0, 0, 0, 0) : attitudeVariation(turns);
  return turn[1] === Infinity ? "shorter" : { place: curveVariation(moves), turn };
}
