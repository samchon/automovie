import { AutoMovieGeometryMath as M, AutoMovieGeometryTolerance as Tolerance } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Point = Readonly<AutoMovieVector3Tuple>;
const identity = { x: 0, y: 0, z: 0, w: 1 };

/** Compare the final geometry after all transforms and rounding. */
export const humanApproximation = {
  /** Displacement in a common frame. The extent belongs to the reference feature. */
  position(a: Point, b: Point, extent: number): boolean {
    return Tolerance.withinPosition(
      { x: a[0], y: a[1], z: a[2] }, { x: b[0], y: b[1], z: b[2] }, extent,
    );
  },
  /** A zero reference needs the characteristic extent of the same feature. */
  size: Tolerance.withinSize,
  /** Shortest rotation about one fixed axis, in degrees. */
  angle(actual: number, reference: number): boolean {
    const half = M.radians(M.shortestDegrees(actual - reference)) / 2;
    return Tolerance.withinRotation({ x: 0, y: 0, z: M.sin(half), w: M.cos(half) }, identity);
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
    return cross <= dot * M.tan(M.radians(Tolerance.POLICY.maxRotationDegrees));
  },
};
