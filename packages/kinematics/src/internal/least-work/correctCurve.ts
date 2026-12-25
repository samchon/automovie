import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { addCurves } from "./addCurves";
import { chainCurves } from "./chainCurves";
import { curveKnots } from "./curveKnots";
import { cutCurve } from "./cutCurve";

/**
 * Add a correction to a curve inside one interval.
 *
 * Pieces that lie outside keep their numbers to the last bit. One that the interval cuts
 * goes on behind it as the same cubic from another begin, up to rounding.
 */
export function correctCurve(
  curve: IAutoMovieStagedCurve,
  correction: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve {
  const knots: readonly number[] = curveKnots(curve);
  const [first, last]: readonly [number, number] = [
    Math.min(start, knots[0]!),
    Math.max(end, knots.at(-1)!),
  ];
  return chainCurves([
    ...(first < start ? [cutCurve(curve, first, start)] : []),
    addCurves(cutCurve(curve, start, end), cutCurve(correction, start, end)),
    ...(end < last ? [cutCurve(curve, end, last)] : []),
  ]);
}
