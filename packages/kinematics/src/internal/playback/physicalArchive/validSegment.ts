import type { AutoMovieGeometryViolationCollector } from "@automovie/geometry";

export function validSegment(
  values: readonly number[],
  collector: AutoMovieGeometryViolationCollector,
): boolean {
  if (values.length !== 13 || !values.every(Number.isFinite)) return false;
  collector.unitQuaternion(
    "rotation",
    { x: values[3]!, y: values[4]!, z: values[5]!, w: values[6]! },
    "segment rotation",
  );
  return !collector.items.length;
}
