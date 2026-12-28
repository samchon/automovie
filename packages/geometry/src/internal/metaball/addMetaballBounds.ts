import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IMetaballSupport } from "./IMetaballSupport";

/**
 * Add what each element brings to the least and the greatest density on a box or its low-to-high
 * diagonal.
 *
 * Each positive kernel decreases radially. The nearest point clamps the
 * centre to the box and the farthest takes the farther end on each axis.
 * On a segment, squared distance is convex in the line parameter. Its
 * maximum is at one of the two endpoints. The enclosing box still gives
 * a conservative upper density bound for early rejection.
 *
 * @param interval The least and the greatest density, which grow in place.
 * @param reached Takes each element that reaches the box, in order. The rest add nothing on any
 *   part of the box.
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
    const { centre, radius }: IMetaballSupport = support;
    let near: number = 0;
    let far: number = 0;
    let other: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const a: number = (low[axis]! - centre[axis]!) / radius;
      const b: number = (high[axis]! - centre[axis]!) / radius;
      const min: number = Math.max(0, a, -b);
      near += min * min;
      if (segment) {
        far += a * a;
        other += b * b;
      } else {
        const max: number = Math.max(Math.abs(a), Math.abs(b));
        far += max * max;
      }
    }
    const u: number = 1 - near;
    if (u <= 0) continue;
    reached?.push(support);
    const { strength }: IMetaballSupport = support;
    interval[1] += strength * u * u * u;
    const l: number = 1 - Math.max(far, other);
    if (l > 0) interval[0] += strength * l * l * l;
  }
}
