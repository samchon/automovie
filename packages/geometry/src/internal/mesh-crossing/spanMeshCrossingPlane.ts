import type { ISpatialQueryPlane } from "../mesh-query-hierarchy/ISpatialQueryPlane";
import { COPLANAR_DISTANCE } from "./COPLANAR_DISTANCE";
import type { IMeshCrossingTriangle } from "./IMeshCrossingTriangle";

/**
 * Span the plane that every triangle crossing this one reaches.
 *
 * Two crossing triangles share a point, and it lies on this triangle's plane.
 * A coplanar overlap allows `COPLANAR_DISTANCE`. The slack adds what rounding
 * can turn the normal of a thin triangle over the triangle's own size.
 *
 * @returns The plane, or undefined for a triangle without a normal.
 */
export function spanMeshCrossingPlane(triangle: IMeshCrossingTriangle): ISpatialQueryPlane | undefined {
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
  const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
  if (length === 0) return undefined;
  const square: number = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz);
  const low: readonly number[] = triangle.low;
  const high: readonly number[] = triangle.high;
  const far: number = Math.max(-low[0]!, -low[1]!, -low[2]!, high[0]!, high[1]!, high[2]!);
  return {
    normal: [nx / length, ny / length, nz / length],
    point: a,
    slack: COPLANAR_DISTANCE + 16 * Number.EPSILON * far * (1 + square / length),
  };
}
