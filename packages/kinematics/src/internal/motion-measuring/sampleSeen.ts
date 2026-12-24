import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import { seenSeconds } from "./seenSeconds";

/**
 * Prepare a measure that costs much for a span of time.
 *
 * It is read at every step of the pictures, so its answer over a time is one by samples. A span
 * that is halved asks for the seconds of its halves again, so what was read is kept.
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
    enclose: (start, end) => {
      const values: number[] = [];
      for (const second of seenSeconds({ start, end }, [])) {
        const one: IMeasureRange | IMeasureOpen = read(
          second,
          second < end ? "right" : "left",
        );
        if (one.type === "open") return one;
        values.push(one.first);
      }
      return {
        type: "range",
        least: values.reduce((a, b) => Math.min(a, b)),
        most: values.reduce((a, b) => Math.max(a, b)),
        first: values[0]!,
        last: values.at(-1)!,
        by: "samples",
        bend: 0,
        state: null,
      };
    },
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
