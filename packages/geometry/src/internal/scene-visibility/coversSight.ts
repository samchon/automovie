import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import type { ISightCone } from "./ISightCone";
import { SIGHT_SLACK } from "./SIGHT_SLACK";

/**
 * Whether one cone holds every direction of another, where null is every
 * direction. Twice the slack of the cut lets a cone that comes back through the
 * openings it left by count as held.
 */
export function coversSight(
  outer: ISightCone | null,
  inner: ISightCone | null,
): boolean {
  if (outer === null) return true;
  if (inner === null) return false;
  return inner.rays.every((ray) =>
    outer.planes.every((plane) => V.dot(ray, plane) >= -2 * SIGHT_SLACK),
  );
}
