import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { sameInput } from "../span-recalling/sameInput";

/**
 * List the seconds in which two curves differ in any bit.
 *
 * The pieces of both are walked in order of time. Two pieces that begin together with the same
 * coefficients are the same movement up to the earlier end, so a rest that lasts longer is the same
 * one. A piece that is written from another second counts as changed. A curve rests before its first knot
 * and behind its last one, so these times differ with the values at which it does. Of two curves that end
 * apart only the time behind the earlier end differs for that. Curves that begin apart, or that repeat,
 * differ over all of the time.
 *
 * @param interval Seconds over which the curves are read.
 */
export function curveChanges(
  before: IAutoMovieStagedCurve | null,
  now: IAutoMovieStagedCurve | null,
  interval: IAutoMovieMotionInterval,
): readonly IAutoMovieMotionInterval[] {
  if (before === now) return [];
  if (
    before === null ||
    now === null ||
    before.kind !== now.kind ||
    before.width !== now.width
  )
    return [interval];
  if (before.repeats || now.repeats)
    return sameInput(before, now) ? [] : [interval];
  const [old, next]: readonly [Float64Array, Float64Array] = [
    before.times,
    now.times,
  ];
  if (!Object.is(old[0], next[0])) return [interval];
  const size: number = 4 * now.width;
  const same = (i: number, j: number): boolean => {
    if (!Object.is(old[i], next[j])) return false;
    for (let number: number = 0; number < size; ++number)
      if (
        !Object.is(before.coefficients[size * i + number], now.coefficients[size * j + number])
      )
        return false;
    return true;
  };
  const changed: IAutoMovieMotionInterval[] = [];
  const add = (start: number, end: number): void => {
    const last: IAutoMovieMotionInterval | undefined = changed.at(-1);
    if (last !== undefined && last.end >= start)
      changed[changed.length -
        1] =
        { start: last.start, end: Math.max(last.end, end) };
    else changed.push({ start, end });
  };
  // Before its first knot a curve rests at the value with which its first piece begins.
  if (interval.start < old[0]!)
    for (let number: number = 0; number < size; number += 4)
      if (!Object.is(before.coefficients[number], now.coefficients[number])) {
        add(interval.start, old[0]!);
        break;
      }
  let [i, j]: [number, number] = [0, 0];
  while (i < old.length - 1 && j < next.length - 1) {
    const [first, second]: readonly [number, number] = [
      old[i + 1]!,
      next[j + 1]!,
    ];
    if (!same(i, j)) add(Math.max(old[i]!, next[j]!), Math.min(first, second));
    if (first <= second) ++i;
    if (second <= first) ++j;
  }
  const [ended, ends]: readonly [number, number] = [old.at(-1)!, next.at(-1)!];
  // Behind its last knot a curve rests where its last piece has led it.
  if (!Object.is(ended, ends))
    add(Math.min(ended, ends), Math.max(ended, ends, interval.end));
  else {
    const terminal = before.terminal !== now.terminal &&
      (!before.terminal || !now.terminal ||
        before.terminal.some((v, axis) => !Object.is(v, now.terminal![axis])));
    if (ended < interval.end && (terminal || !same(old.length - 2, next.length - 2)))
      add(ended, interval.end);
    else if (ended === interval.end && terminal)
      add(Math.min(old.at(-2)!, next.at(-2)!), ended);
  }
  return changed;
}
