import { scaled } from "../../authored-measures/scaled";
import type { PartMeasure } from "./PartMeasure";

/** An authored measure times a plain share, kept as a relation where the measure is drawn. */
export function times(share: number, measure: PartMeasure): PartMeasure {
  // Zero times a finite measure keeps no sign, so a mirrored place stays the same number.
  return typeof measure === "number" ? share * measure + 0 : scaled(share, measure);
}
