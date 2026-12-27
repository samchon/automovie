import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  integerMotionKeyCoefficients,
  makeMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

/**
 * Refine a convex distance whose sign controls a step or a strict hit.
 *
 * Run the support search on a common integer grid. A closest point p is
 * final when every support x satisfies p·x >= p·p. The active simplex has
 * at most four vertices. Test its affine projections with integer weights
 * before division. Every strict improvement must change the simplex.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Geometry/GJKClosestPoint.h)
 *   closest-simplex search and supporting plane termination.
 */
export function squaredHullGap(
  a: readonly IMotionKeyFraction[],
  b: readonly IMotionKeyFraction[],
): IMotionKeyFraction | null {
  const coordinates: bigint[] = integerMotionKeyCoefficients([...a, ...b, MOTION_KEY_ONE]);
  const unit: bigint = coordinates.pop()!;
  type Point = readonly [bigint, bigint, bigint];
  const dot = (x: Point, y: Point): bigint => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const sub = (x: Point, y: Point): Point => [x[0] - y[0], x[1] - y[1], x[2] - y[2]];
  const cross = (x: Point, y: Point): Point => [
    x[1] * y[2] - x[2] * y[1],
    x[2] * y[0] - x[0] * y[2],
    x[0] * y[1] - x[1] * y[0],
  ];
  const support = (begin: number, end: number, direction: Point, largest: boolean): Point => {
    let best: bigint | undefined;
    let index: number = begin;
    for (let i: number = begin; i < end; i += 3) {
      const height: bigint = coordinates[i]! * direction[0] +
        coordinates[i + 1]! * direction[1] + coordinates[i + 2]! * direction[2];
      if (best === undefined || (largest ? height > best : height < best)) {
        best = height;
        index = i;
      }
    }
    return [coordinates[index]!, coordinates[index + 1]!, coordinates[index + 2]!];
  };
  let closest: Point = [1n, 0n, 0n];
  let denominator: bigint = 1n;
  let square: bigint = 1n;
  let simplex: readonly Point[] = [];
  // Charge at most one support query per vertex pair before reporting
  // uncertainty. Reusing a support in a new simplex is possible.
  for (let remaining: number = (a.length / 3) * (b.length / 3); remaining >= 0; --remaining) {
    const p: Point = sub(support(0, a.length, closest, false), support(a.length, coordinates.length, closest, true));
    if (simplex.length > 0 && dot(p, closest) * denominator >= square)
      return makeMotionKeyFraction(square, denominator * denominator * unit * unit);
    const previous: readonly Point[] = simplex;
    const edges: Point[] = previous.map((x) => sub(x, p));
    if (edges.length === 3) {
      const [x, y, z] = edges as [Point, Point, Point];
      const det: bigint = dot(x, cross(y, z));
      if (det !== 0n) {
        const sign: bigint = det > 0n ? 1n : -1n;
        const u: bigint = -sign * dot(p, cross(y, z));
        const v: bigint = -sign * dot(p, cross(z, x));
        const w: bigint = -sign * dot(p, cross(x, y));
        if (u >= 0n && v >= 0n && w >= 0n && u + v + w <= det * sign)
          return MOTION_KEY_ZERO;
      }
    }
    closest = p;
    square = dot(p, p);
    denominator = 1n;
    simplex = [p];
    // Only a face containing the new support can improve the old projection.
    for (const [i, x] of edges.entries()) {
      const xx: bigint = dot(x, x);
      const px: bigint = -dot(p, x);
      if (px > 0n && px < xx)
        take([p, previous[i]!], xx, px, x, 0n, x);
      for (let j: number = 0; j < i; ++j) {
        const y: Point = edges[j]!;
        const yy: bigint = dot(y, y);
        const xy: bigint = dot(x, y);
        const py: bigint = -dot(p, y);
        const d: bigint = xx * yy - xy * xy;
        const u: bigint = px * yy - py * xy;
        const v: bigint = py * xx - px * xy;
        if (u > 0n && v > 0n && u + v < d)
          take([p, previous[i]!, previous[j]!], d, u, x, v, y);
      }
    }
    if (square === 0n) return MOTION_KEY_ZERO;

    function take(face: Point[], d: bigint, u: bigint, x: Point, v: bigint, y: Point): void {
      const q: Point = [
        d * p[0] + u * x[0] + v * y[0],
        d * p[1] + u * x[1] + v * y[1],
        d * p[2] + u * x[2] + v * y[2],
      ];
      const candidate: bigint = dot(q, q);
      if (candidate * denominator * denominator >= square * d * d) return;
      closest = q;
      denominator = d;
      square = candidate;
      simplex = face;
    }
  }
  return null;
}
