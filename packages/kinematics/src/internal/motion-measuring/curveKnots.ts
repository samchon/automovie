import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** The seconds strictly inside an interval at which a curve changes its cubic, in all its passes. */
export function curveKnots(
  curve: IAutoMovieStagedCurve,
  interval: IAutoMovieMotionInterval,
): readonly number[] {
  const { times, repeats } = curve;
  const passes: number = repeats?.count ?? 1;
  const period: number = times[times.length - 1]! - times[0]!;
  // One pass more on each side covers the rounding of the quotient.
  const first: number = Math.max(
    0,
    Math.floor((interval.start - times[0]!) / period) - 1,
  );
  const last: number = Math.min(
    passes - 1,
    Math.ceil((interval.end - times[0]!) / period) + 1,
  );
  const found: number[] = [];
  for (let pass: number = first; pass <= last; ++pass)
    for (let knot: number = pass === 0 ? 0 : 1; knot < times.length; ++knot) {
      const second: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
        times,
        knot,
        pass,
      );
      if (second > interval.start && second < interval.end) found.push(second);
    }
  return found;
}
