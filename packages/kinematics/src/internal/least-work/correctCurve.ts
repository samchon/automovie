import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { coverTime } from "../curve-writing/coverTime";
import { curveEnd } from "../staged-motion/curveEnd";
import { addCurves } from "./addCurves";
import { chainCurves } from "./chainCurves";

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
  const { times } = curve;
  const [first, last]: readonly [number, number] = [
    Math.min(start, times[0]!),
    Math.max(end, curveEnd(curve)),
  ];
  return chainCurves([
    ...(first < start ? [coverTime(curve, { start: first, end: start })] : []),
    addCurves(
      coverTime(curve, { start, end }),
      coverTime(correction, { start, end }),
    ),
    ...(end < last ? [coverTime(curve, { start: end, end: last })] : []),
  ]);
}
