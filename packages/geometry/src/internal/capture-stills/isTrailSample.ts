import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { isTrailProjection } from "./isTrailProjection";

/** Check one stored trail sample's fields other than its clock. */
export function isTrailSample(sample: ICaptureRecordFields): boolean {
  return (
    (sample.entry === null ||
      (typeof sample.entry === "number" &&
        Number.isSafeInteger(sample.entry) &&
        sample.entry >= 0)) &&
    isTrailProjection(sample.projection)
  );
}
