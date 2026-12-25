import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import { sampleMeasure } from "./sampleMeasure";

/**
 * Prepare a measure that is read at single seconds, so that its answer over a time is one by samples.
 *
 * A span that is halved asks for the seconds of its halves again, so what was read is kept.
 */
export function sampleSeen(
  measure: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IMeasureRange | IMeasureOpen,
): ISampler {
  const known: Record<AutoMovieCompilerSide, Map<number, IMeasureRange | IMeasureOpen>> = {
    left: new Map(),
    right: new Map(),
  };
  const read: ISampler["read"] = (second, side) => {
    const before: IMeasureRange | IMeasureOpen | undefined = known[side].get(
      second,
    );
    if (before) return before;
    const found: IMeasureRange | IMeasureOpen = measure(second, side);
    known[side].set(second, found);
    return found;
  };
  return {
    read,
    enclose: (start, end) => sampleMeasure(read, start, end, null),
  };
}

/** Both ways to ask for a measure. */
interface ISampler {
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IMeasureRange | IMeasureOpen;
  readonly enclose: (
    start: number,
    end: number,
  ) => IMeasureRange | IMeasureOpen;
}
