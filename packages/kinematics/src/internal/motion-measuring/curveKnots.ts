import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { listCurveKnots } from "../mass-movement/listCurveKnots";

/** The seconds strictly inside an interval at which a curve changes its cubic, in all its passes. */
export function curveKnots(
  curve: IAutoMovieStagedCurve,
  interval: IAutoMovieMotionInterval,
): readonly number[] {
  return listCurveKnots(curve, interval.start, interval.end, false).filter(
    (second) => second > interval.start && second < interval.end,
  );
}
