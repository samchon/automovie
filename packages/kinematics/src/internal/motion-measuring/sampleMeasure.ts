import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import { seenSeconds } from "./seenSeconds";

/**
 * Read a measure over a span between two neighbouring cuts: at both ends, in the middle and at every
 * step of the pictures.
 *
 * @param read Read it at one second and side. A measure that follows a turn goes on from
 * the reading before.
 */
export function sampleMeasure(
  read: (
    second: number,
    side: AutoMovieCompilerSide,
    before: IMeasureRange | null,
  ) => IMeasureRange | IMeasureOpen,
  start: number,
  end: number,
  before: IMeasureRange | null,
): IMeasureRange | IMeasureOpen {
  const samples: (readonly [number, number])[] = [];
  let offsets: (readonly [number, number])[] | undefined;
  let [least, most]: [number, number] = [Infinity, -Infinity];
  let last: IMeasureRange | null = before;
  for (const second of seenSeconds({ start, end }, [])) {
    const one: IMeasureRange | IMeasureOpen = read(
      second,
      second < end ? "right" : "left",
      last,
    );
    if (one.type === "open") return one;
    [least, most] = [Math.min(least, one.least), Math.max(most, one.most)];
    if (one.offsets && !offsets) offsets = samples.map(() => [0, 0] as const);
    offsets?.push(one.offsets?.[0] ?? [0, 0]);
    samples.push([second, one.first]);
    last = one;
  }
  return {
    type: "range",
    least,
    most,
    first: samples[0]![1],
    last: samples.at(-1)![1],
    by: "samples",
    samples,
    ...(offsets && { offsets }),
    state: last!.state,
  };
}
