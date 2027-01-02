import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { lengthOf } from "../least-work/lengthOf";
import { adjacentSecond } from "./adjacentSecond";

/**
 * Let what a curve moves come to rest behind a second, from the value and the rate that it has there.
 *
 * It brakes evenly, as sharply as its rig allows, or else as sharply as it has changed its rate at
 * most until then. So what has set off gently does not stop dead. It rests no later than at the
 * second at which something else begins, and within the room that is left to it.
 *
 * @param props.curve The curve up to the second.
 * @param props.from The value at which it goes on. Absent, its own one.
 * @param props.until The second by which it rests at the latest.
 * @param props.soon The second by which it rests when it has never changed its rate and no limit is known.
 * @param props.sharpest The greatest change of its rate in a second, or `null` when none is known.
 * @param props.range The least and the greatest value of a scalar curve. Absent, none.
 * @returns The way until it rests, or `null` when it rests already or has no room to brake.
 */
export function brakeCurve(props: {
  readonly curve: IAutoMovieStagedCurve;
  readonly second: number;
  readonly from?: Float64Array;
  readonly until: number;
  readonly soon: number;
  readonly sharpest: number | null;
  readonly range?: readonly [least: number, most: number];
}): IAutoMovieStagedCurve | null {
  const { curve, second, until, range } = props;
  if (until <= second) return null;
  const { kind, width } = curve;
  // Synchronous non-reentrant scratch buffers avoid transient Float64Array allocations per call.
  const values: Float64Array = SCRATCH_VALUES[width] ?? new Float64Array(width);
  const rates: Float64Array = SCRATCH_RATES[width] ?? new Float64Array(width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    curve,
    second,
    "left",
    values,
    rates,
    0,
  );
  const from: Float64Array = props.from ?? values;
  const speed: number = lengthOf(rates);
  if (speed === 0) return null;
  // Of an even braking the way is half of what the rate would lead it in that time.
  const room: number = range === undefined
    ? Infinity
    : (2 * Math.max(0, rates[0]! > 0 ? range[1] - from[0]! : from[0]! - range[0])) / speed;
  if (room <= 0) return null;
  const sharpest: number = props.sharpest ?? sharpestUntil(curve, second);
  const lasting: number = Math.min(
    until - second,
    room,
    sharpest > 0 ? speed / sharpest : props.soon - second,
  );
  let end = Math.min(until, second + lasting);
  // Rounding the stop to a clock tick can shorten a saturated brake.
  // Use the next representable second only when both the range and clock allow it.
  if (end - second > room) end = adjacentSecond(end, false);
  if (sharpest > 0 && speed / (end - second) > sharpest && end < until && end - second < room) {
    const tick = adjacentSecond(end, true);
    if (tick <= until && tick - second <= room) end = tick;
  }
  if (end <= second) return null;
  // Constant deceleration is quadratic. Reconstructing a cubic from a rounded
  // destination amplifies the position error by the inverse squared duration.
  const span = end - second;
  const coefficients: Float64Array = new Float64Array(4 * width);
  for (let c: number = 0; c < width; ++c) {
    coefficients[4 * c] = from[c]!;
    coefficients[4 * c + 1] = rates[c]!;
    coefficients[4 * c + 2] = -(rates[c]! / span) / 2;
  }
  return {
    kind,
    width,
    times: Float64Array.of(second, end),
    coefficients,
  };
}

/** Fixed-width scratch views reused across synchronous `brakeCurve` calls. */
const SCRATCH_VALUES: readonly Float64Array[] = [
  new Float64Array(0),
  new Float64Array(1),
  new Float64Array(2),
  new Float64Array(3),
  new Float64Array(4),
];

const SCRATCH_RATES: readonly Float64Array[] = [
  new Float64Array(0),
  new Float64Array(1),
  new Float64Array(2),
  new Float64Array(3),
  new Float64Array(4),
];

/** The greatest change of rate that a curve has had before a second. Within a piece it changes evenly. */
function sharpestUntil(
  { times, width, coefficients }: IAutoMovieStagedCurve,
  second: number,
): number {
  let most: number = 0;
  for (
    let piece: number = 0;
    piece < times.length - 1 && times[piece]! < second;
    ++piece
  ) {
    const span = Math.min(times[piece + 1]!, second) - times[piece]!;
    let start = 0;
    let end = 0;
    for (let c = 0; c < width; ++c) {
      const at = 4 * (width * piece + c);
      const a = 2 * coefficients[at + 2]!;
      const b = a + 6 * coefficients[at + 3]! * span;
      start += a * a;
      end += b * b;
    }
    most = Math.max(most, start, end);
  }
  return Math.sqrt(most);
}
