import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";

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
    return {
      type: "range",
      least: one.least - other.most,
      most: one.most - other.least,
      first: one.first - other.first,
      last: one.last - other.last,
      by: one.by === "proof" && other.by === "proof" ? "proof" : "samples",
      bend: one.bend + other.bend,
      state: null,
    };
  };
  return {
    unit: a.unit,
    cuts: [...a.cuts, ...b.cuts],
    enclose: (start, end) =>
      less(a.enclose(start, end, null), b.enclose(start, end, null)),
    read: (second, side) => less(a.read(second, side), b.read(second, side)),
  };
}
