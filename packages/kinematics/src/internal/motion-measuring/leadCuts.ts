import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { cubicFrom } from "./cubicFrom";
import { curveKnots } from "./curveKnots";

/**
 * A share in [0, 1] can touch either bound inside a cubic with explicit
 * rates. Split at the turns so one such instant never names a whole span.
 */
export function leadCuts(
  curve: IAutoMovieStagedCurve,
  interval: IAutoMovieMotionInterval,
): readonly number[] {
  const cuts: number[] = [];
  let from = interval.start;
  for (const end of [...curveKnots(curve, interval), interval.end]) {
    if (end > from)
      for (
        const offset of
        AutoMovieGeometryCubicPieceOperations.cubicTurns(cubicFrom(curve, 0, from), 0, 0, end - from)
      ) {
        const second = from + offset;
        if (second > from && second < end) cuts.push(second);
      }
    if (end < interval.end) cuts.push(end);
    from = end;
  }
  return cuts;
}
