import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";

/** A measure with the other sign, so that its least value is the greatest one of the measure. */
export function sourceOpposite(
  { cuts, enclose, read, unit }: IMeasureSource,
): IMeasureSource {
  const turn = (
    range: IMeasureRange | IMeasureOpen,
  ): IMeasureRange | IMeasureOpen =>
    range.type === "open"
      ? range
      : {
          ...range,
          least: -range.most,
          most: -range.least,
          first: -range.first,
          last: -range.last,
        };
  return {
    unit,
    cuts,
    enclose: (start, end) => turn(enclose(start, end, null)),
    read: (second, side) => turn(read(second, side)),
  };
}
