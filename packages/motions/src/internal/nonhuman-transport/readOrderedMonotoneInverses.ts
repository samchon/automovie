import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import type { IMonotoneInverseDomain } from "./readOrderedMonotoneInverses-operations/IMonotoneInverseDomain";

/** Locate ascending targets with one probe per shared binary64 bracket. */
export function readOrderedMonotoneInverses(
  f: (t: number) => number,
  { start, end, atStart, atEnd }: IMonotoneInverseDomain,
  targets: readonly number[],
): number[] {
  const times: number[] = new Array<number>(targets.length).fill(Infinity);
  let first: number = 0;
  let last: number = targets.length;
  while (first < last && targets[first]! <= atStart) times[first++] = start;
  while (last > first && targets[last - 1]! > atEnd) --last;
  if (first === last) return times;

  const after: (value: number) => number = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    targets.length,
    (index: number): number => targets[index]!,
  );
  narrow(first, last, start, end, 0);
  return times;

  function narrow(
    first: number,
    last: number,
    low: number,
    high: number,
    step: number,
  ): void {
    // Follow the scalar inverse's midpoint and tie rule on every target's path.
    for (; step < 1100; ++step) {
      const middle: number = low + (high - low) / 2;
      if (middle === low || middle === high) break;
      const value: number = f(middle);
      if (value < targets[first]!) low = middle;
      else if (value < targets[last - 1]!) {
        const split: number = after(value);
        narrow(first, split, low, middle, step + 1);
        first = split;
        low = middle;
      } else high = middle;
    }
    times.fill(high, first, last);
  }
}
