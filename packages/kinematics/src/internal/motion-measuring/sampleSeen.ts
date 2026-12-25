import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import { sampleMeasure } from "./sampleMeasure";

/**
 * Prepare a measure that is read at single seconds, so that its answer over a time is one by samples.
 *
 * A span that is halved asks for the seconds of its halves again, so recent readings are kept
 * in a bounded per-side LRU without retaining unbounded off-knot entries over long query streams.
 */
export function sampleSeen(
  measure: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IMeasureRange | IMeasureOpen,
): ISampler {
  const known: Record<
    AutoMovieCompilerSide,
    Map<number, IMeasureRange | IMeasureOpen>
  > = {
    left: new Map(),
    right: new Map(),
  };
  const read: ISampler["read"] = (second, side) => {
    const bucket: Map<number, IMeasureRange | IMeasureOpen> = known[side];
    const before: IMeasureRange | IMeasureOpen | undefined = bucket.get(second);
    if (before) {
      bucket.delete(second);
      bucket.set(second, before);
      return before;
    }
    const found: IMeasureRange | IMeasureOpen = measure(second, side);
    if (bucket.size >= MAX_SEEN) {
      const oldest: number | undefined = bucket.keys().next().value;
      if (oldest !== undefined) bucket.delete(oldest);
    }
    bucket.set(second, found);
    return found;
  };
  return {
    read,
    enclose: (start, end) => sampleMeasure(read, start, end, null),
  };
}

/** Maximum recent readings retained per side for live halving reuse. */
const MAX_SEEN: number = 64;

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
