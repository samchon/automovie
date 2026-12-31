import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import type { IAskedRange } from "./IAskedRange";

/** Read bounds and their change at one second, from one side. An absent bound asks for nothing. */
export function askRange(
  { least, most }: IMeasureBounds,
  second: number,
  side: AutoMovieCompilerSide,
): IAskedRange {
  const [lower, leastRate] = least === null ? [-Infinity, 0] : read(least);
  if (least !== null && least === most)
    return { least: lower, most: lower, leastRate, mostRate: leastRate };
  const [upper, mostRate] = most === null ? [Infinity, 0] : read(most);
  return { least: lower, most: upper, leastRate, mostRate };

  function read(bound: IMeasureBound): readonly [value: number, rate: number] {
    if (side === "right") {
      const cubic: Float64Array = bound.from(second);
      return [cubic[0]!, cubic[1]!];
    }
    // Seen from the left, the cubic that ends at the second counts, and before the first key nothing changes.
    let low: number = 0;
    let high: number = bound.cuts.length;
    while (low < high) {
      const middle: number = low + Math.floor((high - low) / 2);
      if (bound.cuts[middle]! < second) low = middle + 1;
      else high = middle;
    }
    const begin: number | undefined = bound.cuts[low - 1];
    const cubic: Float64Array = bound.from(begin ?? second);
    if (begin === undefined) return [cubic[0]!, 0];
    const over: number = second - begin;
    return [
      cubic[0]! + over * (cubic[1]! + over * (cubic[2]! + over * cubic[3]!)),
      cubic[1]! + over * (2 * cubic[2]! + 3 * over * cubic[3]!),
    ];
  }
}
