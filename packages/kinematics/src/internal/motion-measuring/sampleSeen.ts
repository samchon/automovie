import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import { sampleMeasure } from "./sampleMeasure";

/**
 * Prepare a measure that is read at single seconds, so that its answer over a time is one by samples.
 *
 * A part that is halved shows the pictures of the whole again, and both halves share a second. Each
 * second is therefore measured once from each side, because the two sides of a cut may differ.
 */
export function sampleSeen(
  measure: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IMeasureRange | IMeasureOpen,
): ISampler {
  const known: Readonly<Record<AutoMovieCompilerSide, Map<number | "-0", IMeasureRange | IMeasureOpen>>> = {
    left: new Map(),
    right: new Map(),
  };
  const read: ISampler["read"] = (second, side) => {
    const key = Object.is(second, -0) ? "-0" : second;
    const before: IMeasureRange | IMeasureOpen | undefined = known[side].get(
      key,
    );
    if (before) return before;
    const found: IMeasureRange | IMeasureOpen = measure(second, side);
    known[side].set(key, found);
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
