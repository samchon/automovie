/**
 * The shares along two segments of their closest points, each in [0, 1]
 * (Ericson 2005, section 5.1.9, `ClosestPtSegmentSegment`).
 */
export function closestSoftCordSegmentShares(
  x: Float64Array<ArrayBufferLike>,
  a: number,
  b: number,
): [number, number] {
  // FCL ae86ecde7880 (`closestPtSegmentSegment`, BSD-3-Clause) forms three
  // fixed-size vectors. Read their components from the packed particle buffer.
  const fromA: number = a * 3;
  const fromB: number = b * 3;
  const ax: number = x[fromA + 3] - x[fromA];
  const ay: number = x[fromA + 4] - x[fromA + 1];
  const az: number = x[fromA + 5] - x[fromA + 2];
  const bx: number = x[fromB + 3] - x[fromB];
  const by: number = x[fromB + 4] - x[fromB + 1];
  const bz: number = x[fromB + 5] - x[fromB + 2];
  const rx: number = x[fromA] - x[fromB];
  const ry: number = x[fromA + 1] - x[fromB + 1];
  const rz: number = x[fromA + 2] - x[fromB + 2];
  const aa: number = ax * ax + ay * ay + az * az;
  const ee: number = bx * bx + by * by + bz * bz;
  const f: number = bx * rx + by * ry + bz * rz;
  function clamp(v: number): number {
    return Math.max(0, Math.min(1, v));
  }
  if (aa === 0 && ee === 0) return [0, 0];
  if (aa === 0) return [0, clamp(f / ee)];
  const c: number = ax * rx + ay * ry + az * rz;
  if (ee === 0) return [clamp(-c / aa), 0];
  const bb: number = ax * bx + ay * by + az * bz;
  const denom: number = aa * ee - bb * bb;
  let s: number = denom !== 0 ? clamp((bb * f - c * ee) / denom) : 0;
  let t: number = (bb * s + f) / ee;
  if (t < 0) {
    t = 0;
    s = clamp(-c / aa);
  } else if (t > 1) {
    t = 1;
    s = clamp((bb - c) / aa);
  }
  return [s, t];
}
