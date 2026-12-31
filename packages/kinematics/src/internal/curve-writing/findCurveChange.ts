import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { equalCurves } from "../staged-motion/equalCurves";

/**
 * Find the time in which two curves are not the same numbers, or `null` where
 * they are the same all along.
 *
 * Only equal numbers count as the same, so whatever was read outside of that
 * time would be read again without a difference.
 *
 * @param whole The time of both, for a curve that only one side has.
 */
export function findCurveChange(
  a: IAutoMovieStagedCurve | null,
  b: IAutoMovieStagedCurve | null,
  whole: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval | null {
  if (a === b) return null;
  if (
    a === null ||
    b === null ||
    a.width !== b.width ||
    a.kind !== b.kind
  )
    return whole;
  if (a.repeats || b.repeats) return equalCurves(a, b) ? null : whole;
  const size: number = 4 * a.width;
  const isSame = (one: number, other: number): boolean => {
    if (a.times[one] !== b.times[other]) return false;
    if (a.times[one + 1] !== b.times[other + 1]) return false;
    for (let index: number = 0; index < size; ++index)
      if (
        a.coefficients[size * one + index] !==
        b.coefficients[size * other + index]
      )
        return false;
    return true;
  };
  const [last, end]: readonly [number, number] = [
    a.times.length - 1,
    b.times.length - 1,
  ];
  const common: number = Math.min(last, end);
  let front: number = 0;
  while (front < common && isSame(front, front)) ++front;
  const terminal = a.terminal !== b.terminal &&
    (!a.terminal || !b.terminal || a.terminal.some((v, i) => !Object.is(v, b.terminal![i])));
  if (front === last && front === end && !terminal) return null;
  let begin = Math.min(a.times[front]!, b.times[front]!);
  if (!front && whole.start < begin)
    for (let c = 0; c < size; c += 4)
      if (!Object.is(a.coefficients[c], b.coefficients[c])) {
        begin = whole.start;
        break;
      }
  if (terminal) {
    // A point change at the right boundary must survive interval intersection.
    const tail = Math.min(a.times[last]!, b.times[end]!);
    const start = tail < whole.end ? tail : Math.min(a.times[last - 1]!, b.times[end - 1]!);
    return { start: Math.min(start, begin), end: whole.end };
  }
  let back: number = 0;
  while (back < common - front && isSame(last - 1 - back, end - 1 - back))
    ++back;
  let stop = Math.max(a.times[last - back]!, b.times[end - back]!);
  // Folded curves hold their endpoint outside their written pieces.
  if (!back && !a.terminal && stop < whole.end)
    for (let c = 0; c < size; c += 4) {
      const left = AutoMovieGeometryCubicPieceOperations.cubicValue(a.coefficients, size * (last - 1) + c, a.times[last]! - a.times[last - 1]!);
      const right = AutoMovieGeometryCubicPieceOperations.cubicValue(b.coefficients, size * (end - 1) + c, b.times[end]! - b.times[end - 1]!);
      if (!Object.is(left, right)) {
        stop = whole.end;
        break;
      }
    }
  return { start: begin, end: stop };
}
