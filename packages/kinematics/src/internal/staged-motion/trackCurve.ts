import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveStretch } from "../least-work/ICurveStretch";
import { curveStretch } from "../least-work/curveStretch";
import type { ICurveTrack } from "./ICurveTrack";
import { unrollCurve } from "./unrollCurve";

/**
 * Cut a curve at its knots inside an interval and sum the way of each component from knot
 * to knot. An interval of no length has one knot and no stretch.
 */
export function trackCurve(
  written: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
): ICurveTrack {
  const curve: IAutoMovieStagedCurve = unrollCurve(written, { start, end });
  const { width } = curve;
  const inside: Float64Array = curve.times.filter(
    (second) => second > start && second < end,
  );
  const knots: Float64Array = Float64Array.from(
    start < end ? [start, ...inside, end] : [start],
  );
  const stretches: ICurveStretch[] = [];
  const ways: Float64Array = new Float64Array(width * knots.length);
  const moved: Int32Array = new Int32Array(width * knots.length);
  for (let knot: number = 1; knot < knots.length; ++knot) {
    const stretch: ICurveStretch | null = curveStretch(curve, {
      start: knots[knot - 1]!,
      end: knots[knot]!,
    });
    if (!stretch)
      throw new Error(`A curve has a knot between ${knots[knot - 1]} and ${knots[knot]} s that its times do not name.`);
    stretches.push(stretch);
    for (let at: number = width * knot; at < width * (knot + 1); ++at) {
      const way: number = AutoMovieGeometryCubicPieceOperations.cubicTravel(
        stretch.coefficients,
        4 * (at % width),
        0,
        stretch.seconds,
      );
      ways[at] = ways[at - width]! + way;
      moved[at] = moved[at - width]! + (way === 0 ? 0 : 1);
    }
  }
  return { width, knots, stretches, ways, moved };
}
