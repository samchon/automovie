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
): number {
  const n0: number = nx!;
  const n1: number = ny!;
  const n2: number = nz!;
  let volume: number = 0;
  for (let at: number = 0; at < triangles.length; at += 9) {
    const x0: number = triangles[at]!;
    const y0: number = triangles[at + 1]!;
    const z0: number = triangles[at + 2]!;
    const x1: number = triangles[at + 3]!;
    const y1: number = triangles[at + 4]!;
    const z1: number = triangles[at + 5]!;
    const x2: number = triangles[at + 6]!;
    const y2: number = triangles[at + 7]!;
    const z2: number = triangles[at + 8]!;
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
    volume -= shown * meanDepth(a, b, c);
  }
  return volume;
}

/** The mean over a triangle of its depth where it lies below, from the depths of its corners. */
function meanDepth(a: number, b: number, c: number): number {
  let low: number = a;
  let middle: number = b;
  let high: number = c;
  if (low > middle) {
    const tmp: number = low;
    low = middle;
    middle = tmp;
  }
  if (middle > high) {
    const tmp: number = middle;
    middle = high;
    high = tmp;
  }
  if (low > middle) {
    const tmp: number = low;
    low = middle;
    middle = tmp;
  }
  if (low >= 0) return (a + b + c) / 3;
  return middle <= 0
    ? (high * high * high) / (3 * (high - low) * (high - middle))
    : (a + b + c) / 3 -
        (low * low * low) / (3 * (low - middle) * (low - high));
}
