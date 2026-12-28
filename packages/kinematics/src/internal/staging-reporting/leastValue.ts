import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";

/**
 * Find the least value of a measure over a time.
 *
 * What is returned was read at its second. For a measure whose range is proven no other one is less
 * by more than the resolution, unless it lies in a span as short as the tolerance of time. For one by
 * samples it is the least of the readings.
 *
 * @returns What is missing where it has no value.
 */
export function leastValue(
  source: IMeasureSource,
  { start, end }: IAutoMovieMotionInterval,
  resolution: number,
  time: number,
): ILeastValue | string {
  let [value, at]: [number, number] = [Infinity, start];
  let by: ILeastValue["by"] = "proof";
  const take = (second: number, one: number): void => {
    if (one < value) [value, at] = [one, second];
  };
  const stack: number[] = [];
  const cuts: readonly number[] = [
    start,
    ...[...new Set(source.cuts)].filter((cut) => cut > start && cut < end).sort((
      a,
      b,
    ) => a - b),
    end,
  ];
  for (let index: number = cuts.length - 1; index >= 1; --index)
    stack.push(cuts[index - 1]!, cuts[index]!);
  while (stack.length > 0) {
    const to: number = stack.pop()!;
    const from: number = stack.pop()!;
    const range: IMeasureRange | IMeasureOpen = from < to
      ? source.enclose(from, to, null)
      : source.read(from, "right");
    const middle: number = from + (to - from) / 2;
    const isLong: boolean = to - from > time && middle > from && middle < to;
    if (range.type === "open") {
      if (range.halve && isLong) {
        stack.push(middle, to, from, middle);
        continue;
      }
      return range.missing;
    }
    if (range.by === "samples") by = "samples";
    if (range.samples !== null) {
      for (const [second, one] of range.samples) take(second, one);
      continue;
    }
    take(from, range.first);
    take(to, range.last);
    if (range.least < value - resolution && isLong)
      stack.push(middle, to, from, middle);
  }
  return { value, second: at, by };
}

/** The least value of a measure where it was read. */
interface ILeastValue {
  readonly value: number;
  readonly second: number;
  readonly by: "proof" | "samples";
}
