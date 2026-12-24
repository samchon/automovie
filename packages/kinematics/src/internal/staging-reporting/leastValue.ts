import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";

/**
 * Find the least value of a measure over a time.
 *
 * What is returned was read at its second. No other one is less by more than the resolution,
 * unless it lies in a span as short as the tolerance of time.
 *
 * @returns What is missing where it has no value.
 */
export function leastValue(
  source: IMeasureSource,
  { start, end }: IAutoMovieMotionInterval,
  resolution: number,
  time: number,
): ILeastValue | string {
  let least: ILeastValue = { value: Infinity, second: start, by: "proof" };
  let by: ILeastValue["by"] = "proof";
  const visit = (from: number, to: number): string | null => {
    const range: IMeasureRange | IMeasureOpen = from < to
      ? source.enclose(from, to, null)
      : source.read(from, "right");
    const middle: number = from + (to - from) / 2;
    const isLong: boolean = to - from > time && middle > from && middle < to;
    if (range.type === "open")
      return range.halve && isLong ? (visit(from, middle) ?? visit(middle, to)) : range.missing;
    if (range.first < least.value)
      least = { value: range.first, second: from, by };
    if (range.last < least.value) least = { value: range.last, second: to, by };
    if (range.by === "samples") by = "samples";
    const isKnown: boolean = range.by === "samples"
      ? range.bend <= resolution
      : range.least >= least.value - resolution;
    return isKnown || !isLong
      ? null
      : (visit(from, middle) ?? visit(middle, to));
  };
  const cuts: readonly number[] = [
    start,
    ...[...new Set(source.cuts)].filter((cut) => cut > start && cut < end).sort((
      a,
      b,
    ) => a - b),
    end,
  ];
  for (const [index, to] of cuts.slice(1).entries()) {
    const missing: string | null = visit(cuts[index]!, to);
    if (missing !== null) return missing;
  }
  return { ...least, by };
}

/** The least value of a measure where it was read. */
interface ILeastValue {
  readonly value: number;
  readonly second: number;
  readonly by: "proof" | "samples";
}
