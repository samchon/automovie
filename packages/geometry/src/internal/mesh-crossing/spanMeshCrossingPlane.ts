import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import type { ISpatialQueryPlane } from "../mesh-query-hierarchy/ISpatialQueryPlane";
import type { IMeshCrossingTriangle } from "./IMeshCrossingTriangle";

/** A smaller sum of squares can lose digits of its terms to underflow. */
const LEAST_SQUARE: number = MINIMUM_NORMAL_BINARY64 / Number.EPSILON;

/**
 * Span the plane that every triangle crossing this one reaches.
 *
 * Two crossing triangles share a point, and it lies on this triangle's plane.
 * Rounding moves each corner of both triangles by up to `rounding` on each
 * axis, and over a thin triangle's own size it turns the plane. The slack holds
 * both.
 *
 * @param rounding Largest error of one coordinate in metres, from
 *   `placedCoordinateRounding`.
 * @returns The plane, or undefined where binary64 squares cannot give the
 *   normal its unit length. The caller then prunes by boxes alone.
 */
export function spanMeshCrossingPlane(
  triangle: IMeshCrossingTriangle,
  rounding: number,
): ISpatialQueryPlane | undefined {
  const a: readonly number[] = triangle.corners[0]!;
  const b: readonly number[] = triangle.corners[1]!;
  const c: readonly number[] = triangle.corners[2]!;
  const ux: number = b[0]! - a[0]!;
  const uy: number = b[1]! - a[1]!;
  const uz: number = b[2]! - a[2]!;
  const vx: number = c[0]! - a[0]!;
  const vy: number = c[1]! - a[1]!;
  const vz: number = c[2]! - a[2]!;
  const nx: number = uy * vz - uz * vy;
  const ny: number = uz * vx - ux * vz;
  const nz: number = ux * vy - uy * vx;
  const squared: number = nx * nx + ny * ny + nz * nz;
  // The upper comparison also refuses products that overflowed.
  if (squared >= LEAST_SQUARE && squared < Infinity) {
    const length: number = Math.sqrt(squared);
    const square: number = Math.max(
      ux * ux + uy * uy + uz * uz,
      vx * vx + vy * vy + vz * vz,
    );
    return {
      normal: [nx / length, ny / length, nz / length],
      point: a,
      slack: 4 * rounding * (1 + square / length),
    };
  }
  return undefined;
}
