import type { AutoMovieCoreGeometryObservation } from "../../../../geometry/primitive/AutoMovieCoreGeometryObservation";

/** Match a refused query at the field that made the measurement unavailable. */
export function isMeasurementRefusal(
  result: ReturnType<typeof AutoMovieCoreGeometryObservation.measure>,
  path: string,
  reason: string,
): boolean {
  return !result.success &&
    result.value === null &&
    result.errors.length === 1 &&
    result.errors[0]!.kind === "measurement" &&
    result.errors[0]!.severity === "error" &&
    result.errors[0]!.path === path &&
    result.errors[0]!.reason.includes(reason);
}
