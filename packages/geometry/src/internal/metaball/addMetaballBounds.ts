import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { upperSum } from "../shape-separation/upperSum";
import type { IMetaballSupport } from "./IMetaballSupport";

/** Round a nonnegative product or quotient outward, retaining known exact zeros separately. */
function step(value: number, up: boolean): number {
  if (up && value >= Number.MAX_VALUE) return Infinity;
  if (value === Infinity) return Number.MAX_VALUE;
  if (!up && value === 0) return 0;
  return adjacentFloat64(value, up);
}

function square(gap: number, radius: number, up: boolean): number {
  if (gap === 0) return 0;
  if (gap >= radius) return 1;
  const ratio: number = radius === 1 ? gap : step(gap / radius, up);
  return step(ratio * ratio, up);
}

function cubic(strength: number, q: number, up: boolean): number {
  if (q === 1) return strength;
  let value: number = strength;
  for (let i: number = 0; i < 3; ++i) value = step(value * q, up);
  return value;
}

/**
 * Enclose a sum of decreasing compact kernels on a box or its diagonal.
 *
 * For the upper density use the minimum distance to the box. The maximum
 * distance on a segment occurs at one of its two endpoints. On a box each
 * coordinate chooses its own far endpoint. A squared distance of at least
 * one already gives a zero kernel, so stop that side of the calculation.
 */
export function addMetaballBounds(
  supports: readonly IMetaballSupport[],
  low: AutoMovieVector3Tuple,
  high: AutoMovieVector3Tuple,
  segment: boolean,
  interval: [number, number],
  reached?: IMetaballSupport[],
): void {
  for (const support of supports) {
    const { centre, radius, strength }: IMetaballSupport = support;
    let near: number = 0;
    let far: number = 0;
    let other: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const centreValue: number = centre[axis]!;
      const left: number = low[axis]!;
      const right: number = high[axis]!;
      const gap: number = centreValue < left ? -upperSum(centreValue, -left)
        : centreValue > right ? -upperSum(right, -centreValue) : 0;
      if (gap > 0) {
        near = -upperSum(-near, -square(gap, radius, false));
        if (near >= 1) break;
      }
      if (far >= 1 || other >= 1) continue;
      const a: number = left < centreValue ? upperSum(centreValue, -left) : upperSum(left, -centreValue);
      const b: number = right < centreValue ? upperSum(centreValue, -right) : upperSum(right, -centreValue);
      if (segment) {
        far = upperSum(far, square(a, radius, true));
        other = upperSum(other, square(b, radius, true));
      } else far = upperSum(far, square(Math.max(a, b), radius, true));
    }
    if (near >= 1) continue;
    reached?.push(support);
    const u: number = upperSum(1, -near);
    interval[1] = upperSum(interval[1], cubic(strength, u, true));
    const l: number = -upperSum(-1, Math.max(far, other));
    if (l > 0) interval[0] = -upperSum(-interval[0], -cubic(strength, l, false));
  }
}
