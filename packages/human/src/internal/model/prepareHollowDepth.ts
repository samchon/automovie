import {
  AutoMovieGeometryConvexHullOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * How far taut cloth stands off a face where it bridges a hollow.
 *
 * Cloth drawn over a body follows the convex hull of the skin it rests on. A
 * face in a hollow lies inside that hull, and its depth is the way along its
 * normal to the hull. A face on a bulge or a flat has none. The rule reads only
 * points, so it holds for any body in any pose and at any size.
 *
 * A narrow peak between sampled directions can change the clearance.
 * Keep every point for the hull. Coplanar support triangles can repeat
 * a plane without changing the minimum distance to it.
 *
 * @param points `XYZ` of the skin on which the cloth rests.
 * @returns Depth of a face of nine coordinates, in the unit of the points.
 */
export function prepareHollowDepth(
  points: ArrayLike<number>,
): (face: readonly number[]) => number {
  const support: IAutoMovieVector3[] = [];
  let reach: number = 0;
  for (let at = 0; at < points.length; at += 3) {
    const point: IAutoMovieVector3 = {
      x: points[at]!,
      y: points[at + 1]!,
      z: points[at + 2]!,
    };
    support.push(point);
    reach = Math.max(
      reach,
      Math.abs(point.x),
      Math.abs(point.y),
      Math.abs(point.z),
    );
  }
  const faces = AutoMovieGeometryConvexHullOperations.buildPhysicalHullPlanes(
    support,
  );
  const planeCount: number = faces.length;
  const planes: Float64Array = new Float64Array(planeCount * 4);
  for (let i: number = 0; i < planeCount; ++i) {
    const face = faces[i]!;
    const p: number = i * 4;
    planes[p] = face.normal.x;
    planes[p + 1] = face.normal.y;
    planes[p + 2] = face.normal.z;
    planes[p + 3] = face.offset;
  }
  const planeEnd: number = planeCount * 4;
  // Corners of a flat side stand off its plane by the rounding of coordinates.
  const rounding: number = 16 * Number.EPSILON * reach;
  return function hollowDepth(face: readonly number[]): number {
    if (planeCount === 0) return 0;
    const a: number = face[0]!;
    const b: number = face[1]!;
    const c: number = face[2]!;
    const d: number = face[3]!;
    const e: number = face[4]!;
    const f: number = face[5]!;
    const g: number = face[6]!;
    const h: number = face[7]!;
    const i: number = face[8]!;
    const x: number = (e - b) * (i - c) - (f - c) * (h - b);
    const y: number = (f - c) * (g - a) - (d - a) * (i - c);
    const z: number = (d - a) * (h - b) - (e - b) * (g - a);
    const length: number = AutoMovieGeometryMath.hypot(x, y, z);
    if (length === 0) return 0;
    const nx: number = x / length;
    const ny: number = y / length;
    const nz: number = z / length;
    const mx: number = (a + d + g) / 3;
    const my: number = (b + e + h) / 3;
    const mz: number = (c + f + i) / 3;
    // A large face on a steep wall is deeper at a corner than in its middle.
    let d0: number = Infinity;
    let d1: number = Infinity;
    let d2: number = Infinity;
    let d3: number = Infinity;
    let alive0: boolean = true;
    let alive1: boolean = true;
    let alive2: boolean = true;
    let alive3: boolean = true;
    for (let p: number = 0; p < planeEnd; p += 4) {
      const ox: number = planes[p]!;
      const oy: number = planes[p + 1]!;
      const oz: number = planes[p + 2]!;
      const offset: number = planes[p + 3]!;
      const speed: number = ox * nx + oy * ny + oz * nz;
      if (alive0) {
        const margin: number = offset - (ox * mx + oy * my + oz * mz);
        if (margin <= rounding) alive0 = false;
        else if (speed > 0) d0 = Math.min(d0, margin / speed);
      }
      if (alive1) {
        const margin: number = offset - (ox * a + oy * b + oz * c);
        if (margin <= rounding) alive1 = false;
        else if (speed > 0) d1 = Math.min(d1, margin / speed);
      }
      if (alive2) {
        const margin: number = offset - (ox * d + oy * e + oz * f);
        if (margin <= rounding) alive2 = false;
        else if (speed > 0) d2 = Math.min(d2, margin / speed);
      }
      if (alive3) {
        const margin: number = offset - (ox * g + oy * h + oz * i);
        if (margin <= rounding) alive3 = false;
        else if (speed > 0) d3 = Math.min(d3, margin / speed);
      }
      if (!alive0 && !alive1 && !alive2 && !alive3) return 0;
    }
    return Math.max(
      alive0 ? d0 : 0,
      alive1 ? d1 : 0,
      alive2 ? d2 : 0,
      alive3 ? d3 : 0,
    );
  };
}
