import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { rangeOf } from "../motion-measuring/rangeOf";
import { sampleMeasure } from "../motion-measuring/sampleMeasure";

/** One measure less another one of the same unit. Neither may follow a turn. */
export function sourceLess(
  a: IMeasureSource,
  b: IMeasureSource,
): IMeasureSource {
  const less = (
    one: IMeasureRange | IMeasureOpen,
    other: IMeasureRange | IMeasureOpen,
  ): IMeasureRange | IMeasureOpen => {
    if (one.type === "open") return one;
    if (other.type === "open") return other;
    return rangeOf(
      {
        least: one.least - other.most,
        most: one.most - other.least,
        first: one.first - other.first,
        last: one.last - other.last,
      },
      one.by === "proof" && other.by === "proof" ? "proof" : "samples",
    );
  };
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => less(
    a.read(second, side),
    b.read(second, side),
  );
  return {
    unit: a.unit,
    cuts: [...a.cuts, ...b.cuts],
    enclose: (start, end) => {
      const both: IMeasureRange | IMeasureOpen = less(
        a.enclose(start, end, null),
        b.enclose(start, end, null),
      );
      // Both least values stand at different seconds, so readings are subtracted second by second.
      return both.type === "open" || both.by === "proof"
        ? both
        : sampleMeasure(read, start, end, null);
    },
    read,
  };
}
