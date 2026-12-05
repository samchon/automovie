import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { isPoint } from "../capture-inspection/isPoint";
import { MAXIMUM_TRAIL_TIMES } from "./MAXIMUM_TRAIL_TIMES";

/**
 * Check a stored route: a named polyline of 2 to 1,201 points with positive
 * requested and effective speeds.
 */
export function isTrailRoute(value: unknown): boolean {
  const route: ICaptureRecordFields | null = readCaptureRecordFields(value);
  return (
    route !== null &&
    typeof route.id === "string" &&
    route.id.trim() !== "" &&
    Array.isArray(route.points) &&
    route.points.length >= 2 &&
    route.points.length <= MAXIMUM_TRAIL_TIMES &&
    route.points.every(isPoint) &&
    typeof route.requestedSpeed === "number" &&
    route.requestedSpeed > 0 &&
    typeof route.effectiveSpeed === "number" &&
    route.effectiveSpeed > 0
  );
}
