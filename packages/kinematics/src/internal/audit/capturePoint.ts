import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

// IHMC 4d2cfccb capturePoint/CapturePointTools.java:39-50 and
// CapturePointToolsTest.java:22-48. The caller supplies the pendulum length.
export function capturePoint(center: Vector, velocity: Vector, length: number): Vector | null {
  const omega = Math.sqrt(Gravity.STANDARD / length);
  if (!(omega > 0 && Number.isFinite(omega))) return null;
  const p = V.addScaled(center, velocity, 1 / omega);
  return Number.isFinite(p.x) && Number.isFinite(p.z) ? p : null;
}
