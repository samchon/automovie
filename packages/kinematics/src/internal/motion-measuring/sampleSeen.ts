import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import { sampleMeasure } from "./sampleMeasure";

/**
 * Prepare a measure that is read at single seconds, so that its answer over a time is one by samples.
 */
export function sampleSeen(
  measure: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IMeasureRange | IMeasureOpen,
): ISampler {
  return {
    read: measure,
    enclose: (start, end) => sampleMeasure(measure, start, end, null),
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
