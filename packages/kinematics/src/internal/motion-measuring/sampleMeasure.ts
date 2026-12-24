import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";

/**
 * Read a measure at both ends and in the middle of a span, where nothing bounds it.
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
  const first: IMeasureRange | IMeasureOpen = read(start, "right", before);
  if (first.type === "open") return first;
  const middle: IMeasureRange | IMeasureOpen = read(
    start + (end - start) / 2,
    "right",
    first,
  );
  if (middle.type === "open") return middle;
  const last: IMeasureRange | IMeasureOpen = read(end, "left", middle);
  if (last.type === "open") return last;
  const all: readonly IMeasureRange[] = [first, middle, last];
  return {
    type: "range",
    least: Math.min(...all.map((one) => one.least)),
    most: Math.max(...all.map((one) => one.most)),
    first: first.first,
    last: last.last,
    by: "samples",
    bend: Math.abs(middle.first - (first.first + last.last) / 2),
    state: last.state,
  };
}
