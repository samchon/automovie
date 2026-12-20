import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { readSupport } from "./readSupport";

export function balanceSample(
  center: Vector,
  velocity: Vector,
  supports: readonly NonNullable<ReturnType<typeof readSupport>>[],
): number | null {
  const points = supports.flatMap((support) => support.patch);
  const floor = points[0]?.y;
  if (floor === undefined || points.some((p) => p.y !== floor) || !(center.y > floor)) return null;
  // IHMC 4d2cfccb capturePoint/CapturePointTools.java:39-50 and
  // CapturePointToolsTest.java:22-48. Project onto horizontal world XZ.
  const omega = Math.sqrt(Gravity.STANDARD / (center.y - floor));
  const capture = V.addScaled(center, velocity, 1 / omega);
  const polygon = Geometry.prepareConvexHull2D()(points);
  const distance = Geometry.preparePointHullDistance(polygon)(capture);
  return distance <= Number.MAX_VALUE ? distance : null;
}
