import { isPoint } from "../capture-inspection/isPoint";
import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { isTrailBaseline } from "./isTrailBaseline";
import { isTrailProjection } from "./isTrailProjection";
import { isTrailSupport } from "./isTrailSupport";

/**
 * Check one stored motion sample's fields other than its clock. A baseline is
 * admitted only on a routed trail.
 */
export function isTrailMotionSample(
  sample: ICaptureRecordFields,
  routed: boolean,
): boolean {
  return (
    (sample.entry === null ||
      (typeof sample.entry === "number" &&
        Number.isSafeInteger(sample.entry) &&
        sample.entry >= 0)) &&
    (sample.baseline === undefined ||
      (routed && isTrailBaseline(sample.baseline))) &&
    (sample.phase === undefined ||
      (typeof sample.phase === "number" &&
        sample.phase >= 0 &&
        sample.phase < 1)) &&
    (sample.forward === undefined || isPoint(sample.forward)) &&
    isTrailProjection(sample.projection) &&
    (sample.support === undefined || isTrailSupport(sample.support))
  );
}
