import { AutoMovieGeometryMath as Geometry } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { capturePoint } from "./capturePoint";
import type { readSupport } from "./readSupport";

export function balanceSample(
  center: Vector,
  velocity: Vector,
  supports: readonly NonNullable<ReturnType<typeof readSupport>>[],
): number | null {
  const points = supports.flatMap((support) => support.patch);
  const floor = points[0]?.y;
  if (floor === undefined || points.some((p) => p.y !== floor) || !(center.y > floor)) return null;
  const capture = capturePoint(center, velocity, center.y - floor);
  if (!capture) return null;
  const polygon = Geometry.prepareConvexHull2D()(points);
  const distance = Geometry.preparePointHullDistance(polygon)(capture);
  return distance <= Number.MAX_VALUE ? distance : null;
}
