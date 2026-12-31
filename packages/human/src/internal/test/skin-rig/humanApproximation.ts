import { AutoMovieGeometryMath, AutoMovieGeometryTolerance } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Point = Readonly<AutoMovieVector3Tuple>;
const identity = { x: 0, y: 0, z: 0, w: 1 };

/** Compare the final geometry after all transforms and rounding. */
export const humanApproximation = {
  /** Displacement in a common frame. The extent belongs to the reference feature. */
  position(a: Point, b: Point, extent: number): boolean {
    return AutoMovieGeometryTolerance.withinPosition(
      { x: a[0], y: a[1], z: a[2] }, { x: b[0], y: b[1], z: b[2] }, extent,
    );
  },
  /** A zero reference needs the characteristic extent of the same feature. */
  size: AutoMovieGeometryTolerance.withinSize,
  /** Shortest rotation about one fixed axis, in degrees. */
  angle(actual: number, reference: number): boolean {
    const half = AutoMovieGeometryMath.radians(AutoMovieGeometryMath.shortestDegrees(actual - reference)) / 2;
    return AutoMovieGeometryTolerance.withinRotation({ x: 0, y: 0, z: AutoMovieGeometryMath.sin(half), w: AutoMovieGeometryMath.cos(half) }, identity);
  },
  /** Compare directed tangents or normals. A single axis cannot measure twist. */
  direction(a: Point, b: Point): boolean {
    const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    if (!(dot > 0 && Number.isFinite(dot))) return false;
    const cross = Math.hypot(
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    );
    return cross <= dot * AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(AutoMovieGeometryTolerance.POLICY.maxRotationDegrees));
  },
};
