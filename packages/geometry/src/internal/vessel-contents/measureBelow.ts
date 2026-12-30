import { meanTriangleDepth } from "./meanTriangleDepth";

/**
 * Measure how much of a closed surface lies below a plane.
 *
 * Between each triangle and the plane stands a prism whose signed volume is the depth over the area that
 * the triangle shows along the normal. The prisms of all triangles add up to what lies below, whether
 * the surface is convex or hollow.
 *
 * @param triangles Nine numbers each, outward, in metres.
 * @param normal Unit normal of the plane, up.
 * @param height Where the plane crosses its normal through the origin, metres.
 * @returns Cubic metres, below 0 for a surface that is seen from inside.
 */
export function measureBelow(
  triangles: ArrayLike<number>,
  [nx, ny, nz]: readonly number[],
  height: number,
  corners?: Int32Array,
): number {
  const n0: number = nx!;
  const n1: number = ny!;
  const n2: number = nz!;
  let volume: number = 0;
  const count: number = corners?.length ?? triangles.length / 3;
  for (let i: number = 0; i < count; i += 3) {
    const p: number = 3 * (corners ? corners[i]! : i);
    const q: number = 3 * (corners ? corners[i + 1]! : i + 1);
    const r: number = 3 * (corners ? corners[i + 2]! : i + 2);
    const x0: number = triangles[p]!;
    const y0: number = triangles[p + 1]!;
    const z0: number = triangles[p + 2]!;
    const x1: number = triangles[q]!;
    const y1: number = triangles[q + 1]!;
    const z1: number = triangles[q + 2]!;
    const x2: number = triangles[r]!;
    const y2: number = triangles[r + 1]!;
    const z2: number = triangles[r + 2]!;
    const a: number = height - n0 * x0 - n1 * y0 - n2 * z0;
    const b: number = height - n0 * x1 - n1 * y1 - n2 * z1;
    const c: number = height - n0 * x2 - n1 * y2 - n2 * z2;
    if (a <= 0 && b <= 0 && c <= 0) continue;
    const ux: number = x1 - x0;
    const uy: number = y1 - y0;
    const uz: number = z1 - z0;
    const vx: number = x2 - x0;
    const vy: number = y2 - y0;
    const vz: number = z2 - z0;
    const shown: number =
      (n0 * (uy * vz - uz * vy) +
        n1 * (uz * vx - ux * vz) +
        n2 * (ux * vy - uy * vx)) *
      0.5;
    volume -= shown * meanTriangleDepth(a, b, c);
  }
  return volume;
}
