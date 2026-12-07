import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { isPoint } from "../capture-inspection/isPoint";

/**
 * Check a stored support read: a failure, or a supporting path with a local
 * point, a gap and a nonnegative slip.
 */
export function isTrailSupport(value: unknown): boolean {
  const support: ICaptureRecordFields | null = readCaptureRecordFields(value);
  if (support === null) return false;
  return (
    support.success === false ||
    (support.success === true &&
      typeof support.path === "string" &&
      isPoint(support.local) &&
      typeof support.gap === "number" &&
      typeof support.slip === "number" &&
      support.slip >= 0)
  );
}
