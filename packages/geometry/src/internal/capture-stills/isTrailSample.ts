import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { isTrailProjection } from "./isTrailProjection";

/** Check one stored trail sample's fields other than its clock. */
export function isTrailSample(sample: ICaptureRecordFields): boolean {
  return (
    (sample.entry === null || isCount(sample.entry)) &&
    isTrailProjection(sample.projection)
  );
}
