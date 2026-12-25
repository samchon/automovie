import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { cutShape } from "./cutShape";
import { nearestOnSegments } from "./nearestOnSegments";

/**
 * List the corners of what two convex shapes in one plane share.
 *
 * A face cuts whatever lies on it. Two edges share the place where they cross, or both ends
 * of their overlap where they are parallel.
 *
 * @param tolerance Metres up to which two edges count as touching.
 */
export function shareShapes(
  one: readonly Vector[],
  other: readonly Vector[],
  tolerance: number,
): readonly Vector[] {
  if (other.length > 2) return cutShape(one, other);
  if (one.length > 2) return cutShape(other, one);

  const a: readonly [Vector, Vector] = [one[0]!, one.at(-1)!];
  const b: readonly [Vector, Vector] = [other[0]!, other.at(-1)!];
  const [first, second]: readonly [Vector, Vector] = nearestOnSegments(a, b);
  if (V.distance(first, second) > tolerance) return [];
  const [along, beside]: readonly [Vector, Vector] = [
    V.subtract(a[1], a[0]),
    V.subtract(b[1], b[0]),
  ];
  const sine: number = V.length(V.cross(along, beside));
  if (sine > PARALLEL * V.length(along) * V.length(beside)) return [first];
  const ends = (
    from: readonly [Vector, Vector],
    to: readonly [Vector, Vector],
  ): readonly Vector[] =>
    from.filter(
      (end) => V.distance(...nearestOnSegments([end, end], to)) <= tolerance,
    );
  const shared: readonly Vector[] = [...ends(a, b), ...ends(b, a)];
  return shared.length ? shared : [first];
}

/** Sine of the angle below which two edges count as parallel. */
const PARALLEL: number = 1e-6;
