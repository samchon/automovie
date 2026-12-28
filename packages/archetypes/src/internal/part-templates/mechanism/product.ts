import type { PartMeasure } from "./PartMeasure";
import { times } from "./times";

/** The product of two measures, such as a share and the size it is of. */
export function product(left: PartMeasure, right: PartMeasure): PartMeasure {
  if (typeof left === "number") return times(left, right);
  return typeof right === "number" ? times(right, left) : { operator: "*", left, right };
}
