import type { IMeasureBound } from "./IMeasureBound";

/** A bound that never changes. */
export function boundNumber(value: number): IMeasureBound {
  const cubic: Float64Array = Float64Array.of(value, 0, 0, 0);
  return { cuts: [], from: () => cubic };
}
