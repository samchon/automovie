import { scaled } from "../../authored-measures/scaled";
import type { PartMeasure } from "./PartMeasure";

/** An authored measure times a share. */
export function times(share: PartMeasure, measure: PartMeasure): PartMeasure {
  return scaled(share, measure);
}
