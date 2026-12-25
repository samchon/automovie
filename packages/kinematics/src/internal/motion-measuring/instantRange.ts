import type { IMeasureRange } from "./IMeasureRange";

/** One value at one instant. It is read and therefore proven. */
export function instantRange(
  value: number,
  state: Float64Array | null = null,
): IMeasureRange {
  return {
    type: "range",
    least: value,
    most: value,
    first: value,
    last: value,
    by: "proof",
    samples: null,
    state,
  };
}
