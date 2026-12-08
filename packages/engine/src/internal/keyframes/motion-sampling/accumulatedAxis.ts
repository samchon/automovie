import type { IAxisSum } from "./IAxisSum";

/** The blended value of an axis, null where no layer sets it. */
export function accumulatedAxis(sum: IAxisSum): number | null {
  return sum.weight > 0 ? sum.weighted / sum.weight : null;
}
