import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { cutShape } from "./cutShape";

/**
 * List the corners of what two convex shapes in one plane share.
 *
 * A face cuts whatever lies on it. Two edges share the place where they cross, or both ends
 * of their overlap where they are parallel.
 *
 * @param tolerance Metres up to which two edges count as touching.
 */
export function shareShapes(
  one: readonly IAutoMovieVector3[],
  other: readonly IAutoMovieVector3[],
  tolerance: number,
): readonly IAutoMovieVector3[] {
  if (other.length > 2) return cutShape(one, other);
  if (one.length > 2) return cutShape(other, one);

  const a: readonly [IAutoMovieVector3, IAutoMovieVector3] = [one[0]!, one.at(-1)!];
  const b: readonly [IAutoMovieVector3, IAutoMovieVector3] = [other[0]!, other.at(-1)!];
  const { pointA: first, distance } = AutoMovieGeometryMath.closestPointsBetweenSegments(...a, ...b);
  if (distance > tolerance) return [];
  const [along, beside]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
    AutoMovieGeometryVector3.subtract(a[1], a[0]),
    AutoMovieGeometryVector3.subtract(b[1], b[0]),
  ];
  const sine: number = AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(along, beside));
  if (sine > PARALLEL * AutoMovieGeometryVector3.length(along) * AutoMovieGeometryVector3.length(beside)) return [first];
  const ends = (
    from: readonly [IAutoMovieVector3, IAutoMovieVector3],
    to: readonly [IAutoMovieVector3, IAutoMovieVector3],
  ): readonly IAutoMovieVector3[] =>
    from.filter(
      (end) => AutoMovieGeometryMath.closestPointsBetweenSegments(end, end, ...to).distance <= tolerance,
    );
  const shared: readonly IAutoMovieVector3[] = [...ends(a, b), ...ends(b, a)];
  return shared.length ? shared : [first];
}

/** Sine of the angle below which two edges count as parallel. */
const PARALLEL: number = 1e-6;
