import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Point = Readonly<AutoMovieVector3Tuple>;

/** Compare the final geometry after all transforms and rounding. */
export const humanApproximation = {
  /** Displacement in a common frame. The extent belongs to the reference feature. */
  position(a: Point, b: Point, extent: number): boolean {
    return extent > 0 && Number.isFinite(extent) &&
      Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= 0.005 * extent;
  },
  /** A zero reference needs the characteristic extent of the same feature. */
  size(actual: number, reference: number, zeroExtent?: number): boolean {
    const extent = reference === 0 ? zeroExtent : Math.abs(reference);
    return extent !== undefined && extent > 0 && Number.isFinite(extent) &&
      Math.abs(actual - reference) <= 0.005 * extent;
  },
  /** Shortest rotation about one fixed axis, in degrees. */
  angle(actual: number, reference: number): boolean {
    const turn = Math.abs((actual - reference) % 360);
    return Math.min(turn, 360 - turn) <= 0.5;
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
    return cross <= dot * AutoMovieGeometryMath.tan(Math.PI / 360);
  },
};
