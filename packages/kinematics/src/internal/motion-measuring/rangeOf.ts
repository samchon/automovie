import type { IEnclosed } from "./IEnclosed";
import type { IMeasureRange } from "./IMeasureRange";

/** An enclosure as a range of a measure, in another unit and moved by a number of it. */
export function rangeOf(
  { least, most, first, last }: IEnclosed,
  by: IMeasureRange["by"],
  factor: number = 1,
  shift: number = 0,
  state: Float64Array | null = null,
): IMeasureRange {
  const at = (value: number): number => value * factor + shift;
  return {
    type: "range",
    least: at(least),
    most: at(most),
    first: at(first),
    last: at(last),
    by,
    bend: 0,
    state,
  };
}
