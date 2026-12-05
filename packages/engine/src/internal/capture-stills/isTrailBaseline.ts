import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { isPoint } from "../capture-inspection/isPoint";

/** Check a stored route baseline: a time, a yaw, a position and a tangent. */
export function isTrailBaseline(value: unknown): boolean {
  const frame: ICaptureRecordFields | null = readCaptureRecordFields(value);
  return (
    frame !== null &&
    typeof frame.time === "number" &&
    typeof frame.yawDeg === "number" &&
    isPoint(frame.position) &&
    isPoint(frame.tangent)
  );
}
