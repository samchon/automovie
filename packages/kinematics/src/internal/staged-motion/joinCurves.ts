import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICurvePart } from "./ICurvePart";
import { unrollCurve } from "./unrollCurve";

/**
 * Join curves that follow each other to one, without a change of a value or a rate.
 *
 * A curve that is shorter than its part keeps its end value over the rest of it, as a
 * player reads it. Neighbours that keep one value become one piece. A quaternion and its
 * negative are one attitude, so a piece of an attitude that begins on the other side than
 * the piece before it ended changes the sign of all its numbers.
 *
 * A curve that comes again keeps its passes when it stands alone. Beside another one it is
 * written out, because one curve has one number of passes.
 *
 * @param parts The parts by their begin, without a gap. None reaches into a neighbour.
 * @reference [Drake](https://github.com/RobotLocomotion/drake): quaternion sign continuity across consecutive pieces.
 * @reference [ozz-animation](https://github.com/guillaumeblanc/ozz-animation): collapsing constant runs of curve pieces.
 */
export function joinCurves(
  parts: readonly ICurvePart[],
): IAutoMovieStagedCurve {
  const { curve: first, interval } = parts[0]!;
  const { kind, width } = first;
  if (parts.length === 1 && (kind !== "attitude" ||
    !turnsOver(first)))
    return first;

  const single: readonly ICurvePart[] = parts.map(
    ({ curve, interval: during }) => ({
      curve: unrollCurve(curve),
      interval: during,
    }),
  );
  const size: number = 4 * width;
  const most: number = single.reduce(
    (sum, one) => sum + one.curve.times.length + 1,
    0,
  );
  const times: Float64Array = new Float64Array(most + 1);
  const coefficients: Float64Array = new Float64Array(size * most);
  let count: number = 0;
  times[0] = Math.min(first.times[0]!, interval.start);
  const append = (end: number, piece: Float64Array, offset: number): void => {
    if (end <= times[count]!) return;
    const own: number = size * count;
    coefficients.set(piece.subarray(offset, offset + size), own);
    if (count > 0) {
      const before: number = own - size;
      if (
        kind === "attitude" &&
        alongside(coefficients, before, times[count]! - times[count - 1]!, coefficients, own) < 0
      )
        for (let index: number = own; index < own + size; ++index)
          coefficients[index] = 0 - coefficients[index]!;
      if (keepsOn(coefficients, before, size)) count -= 1;
    }
    count += 1;
    times[count] = end;
  };
  for (const { interval: { start, end }, curve } of single) {
    const last: number = curve.times.length - 1;
    if (start < curve.times[0]!)
      append(curve.times[0]!, endValue(curve, 0, 0), 0);
    for (let piece: number = 0; piece < last; ++piece)
      append(curve.times[piece + 1]!, curve.coefficients, size * piece);
    if (curve.times[last]! < end)
      append(end, endValue(curve, last - 1, curve.times[last]! - curve.times[last - 1]!), 0);
  }
  const final = single.at(-1)!.curve;
  return {
    kind,
    width,
    ...(final.terminal && final.times.at(-1) === times[count] && { terminal: final.terminal }),
    times: times.slice(0, count + 1),
    coefficients: coefficients.slice(0, size * count),
  };
}

/** Whether an attitude jumps to the other side at one of its knots, or between two passes. */
function turnsOver(
  { times, coefficients, repeats }: IAutoMovieStagedCurve,
): boolean {
  const last: number = times.length - 1;
  for (let piece: number = 1; piece < last; ++piece)
    if (
      alongside(coefficients, 16 * (piece - 1), times[piece]! - times[piece - 1]!, coefficients, 16 * piece) <
      0
    )
      return true;
  return repeats !== undefined &&
    alongside(coefficients, 16 * (last - 1), times[last]! - times[last - 1]!, coefficients, 0) < 0;
}

/** The product of the quaternion at the end of one piece with that at the begin of another. */
function alongside(
  before: Float64Array,
  first: number,
  seconds: number,
  after: Float64Array,
  next: number,
): number {
  let sum: number = 0;
  for (let index: number = 0; index < 16; index += 4)
    sum +=
      AutoMovieGeometryCubicPieceOperations.cubicValue(before, first + index, seconds) * after[next +
      index]!;
  return sum;
}

/** Whether two pieces that follow each other keep one value. */
function keepsOn(
  coefficients: Float64Array,
  before: number,
  size: number,
): boolean {
  for (let index: number = before; index < before + size; ++index)
    if (
      coefficients[index] !== coefficients[index +
      size] ||
      (index % 4 > 0 &&
      coefficients[index] !== 0)
    )
      return false;
  return true;
}

/** A piece that keeps the value which a curve has at a second of one of its pieces. */
function endValue(
  { width, coefficients, terminal }: IAutoMovieStagedCurve,
  piece: number,
  seconds: number,
): Float64Array {
  const kept: Float64Array = new Float64Array(4 * width);
  for (let component: number = 0; component < width; ++component)
    kept[4 *
      component] =
      seconds > 0 && terminal ? terminal[component]! :
        AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * (width * piece + component), seconds);
  return kept;
}
