import type { IEnclosed } from "./IEnclosed";
import type { IMeasureRange } from "./IMeasureRange";

/** An enclosure as a range of a measure. */
export function rangeOf(
  { least, most, first, last }: IEnclosed,
  by: IMeasureRange["by"],
): IMeasureRange {
  return {
    type: "range",
    least,
    most,
    first,
    last,
    by,
    samples: null,
    state: null,
  };
}
