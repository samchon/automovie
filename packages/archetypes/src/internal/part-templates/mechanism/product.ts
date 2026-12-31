import type { PartMeasure } from "./PartMeasure";

/** The product of two measures, such as a share and the size it is of. */
export function product(left: PartMeasure, right: PartMeasure): PartMeasure {
  return { operator: "*", left, right };
}
