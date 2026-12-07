import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { isPoint } from "../capture-inspection/isPoint";

/**
 * Check a stored projection: a status, with a normalized device point exactly
 * when the status projected one.
 */
export function isTrailProjection(value: unknown): boolean {
  const projection: ICaptureRecordFields | null =
    readCaptureRecordFields(value);
  if (projection === null) return false;
  if (projection.status === "behind" || projection.status === "unprojectable")
    return projection.ndc === undefined;
  return (
    (projection.status === "in-frame" ||
      projection.status === "outside" ||
      projection.status === "depth-clipped") &&
    isPoint(projection.ndc)
  );
}
