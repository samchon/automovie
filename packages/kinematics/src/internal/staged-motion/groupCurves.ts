import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ITimeGroup } from "./ITimeGroup";
import { equalNumbers } from "./equalNumbers";
import { isStill } from "./isStill";

/**
 * Lay the curves with equal times and as many passes beside each other.
 *
 * A curve of one piece without a rate or a rise is a number: it goes into `still` and is
 * never evaluated.
 *
 * @param curves All curves of the motion.
 * @param places Where the first component of each curve lies in the values, -1 for one
 *   that is left out.
 * @param still The values, into which the constants are written.
 */
export function groupCurves(
  curves: readonly IAutoMovieStagedCurve[],
  places: Int32Array,
  still: Float64Array,
): readonly ITimeGroup[] {
  const buckets: Map<string, number[][]> = new Map();
  for (
    const [number, { times, width, coefficients, repeats }] of
    curves.entries()
  ) {
    const place: number = places[number]!;
    if (place < 0) continue;
    if (
      times.length === 2 &&
      isStill(coefficients, width) &&
      (!repeats ||
      repeats.rise.every((
      one,
    ) => one === 0))
    ) {
      for (let component: number = 0; component < width; ++component)
        still[place +
        component] = coefficients[4 *
        component]!;
      continue;
    }
    const key: string = `${passesOf(curves[number]!)} ${times.length} ${times[0]!} ${times[times.length >> 1]!} ${times[times.length - 1]!}`;
    const bucket: number[][] = buckets.get(key) ?? [];
    buckets.set(key, bucket);
    const group: number[] | undefined = bucket.find((one) =>
      equalNumbers(curves[one[0]!]!.times, times),
    );
    if (group) group.push(number);
    else bucket.push([number]);
  }
  return [...buckets.values()].flat().map((numbers) =>
    layGroup(curves, places, numbers),
  );
}

function layGroup(
  curves: readonly IAutoMovieStagedCurve[],
  places: Int32Array,
  numbers: readonly number[],
): ITimeGroup {
  const first: IAutoMovieStagedCurve = curves[numbers[0]!]!;
  const { times } = first;
  const width: number = numbers.reduce(
    (sum, number) => sum + curves[number]!.width,
    0,
  );
  const coefficients: Float64Array = new Float64Array(
    4 * width * (times.length - 1),
  );
  const rises: Float64Array = new Float64Array(width);
  const slots: Int32Array = new Int32Array(width);
  let column: number = 0;
  for (const number of numbers) {
    const own: IAutoMovieStagedCurve = curves[number]!;
    if (own.repeats) rises.set(own.repeats.rise, column);
    for (let component: number = 0; component < own.width; ++component)
      slots[column +
      component] = places[number]! + component;
    for (let piece: number = 0; piece < times.length - 1; ++piece)
      coefficients.set(own.coefficients.subarray(4 * own.width * piece, 4 * own.width * (piece + 1)), 4 * (width * piece + column));
    column += own.width;
  }
  return { times, passes: passesOf(first), width, coefficients, rises, slots };
}

function passesOf({ repeats }: IAutoMovieStagedCurve): number {
  return repeats?.count ?? 1;
}
