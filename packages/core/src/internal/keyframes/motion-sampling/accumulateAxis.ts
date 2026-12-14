import type { IAxisSum } from "./IAxisSum";

/** Add one layer's value of an axis to its sum. */
export function accumulateAxis(
  sum: IAxisSum,
  weight: number,
  value: number | null,
): void {
  if (value === null) return;
  sum.weight += weight;
  sum.weighted += weight * value;
}
