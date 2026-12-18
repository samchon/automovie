import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { pointInPolygon } from "../planar-outline/pointInPolygon";
import { ENVIRONMENT_TOUCH } from "./ENVIRONMENT_TOUCH";
import { measureEnvironmentGap } from "./measureEnvironmentGap";

/**
 * How far a convex area lies inside a floor, metres.
 *
 * Each side of the floor is measured against the area as two convex shapes. No
 * side enters the area exactly when the area lies wholly inside or wholly
 * outside, and its middle tells which.
 *
 * @param area Corners of the area, in order.
 * @param rings The floor's outer ring, then its holes. No side has no length.
 * @returns Zero where they touch, the negative depth of the side that enters
 *   the area deepest, or negative infinity for an area outside the floor.
 */
export function measureEnvironmentMargin(
  area: readonly IAutoMoviePlanarPoint[],
  rings: readonly (readonly IAutoMoviePlanarPoint[])[],
): number {
  let margin: number = Number.POSITIVE_INFINITY;
  for (const ring of rings)
    for (const [at, from] of ring.entries())
      margin = Math.min(
        margin,
        measureEnvironmentGap([from, ring[(at + 1) % ring.length]!], area),
      );
  const middle: IAutoMoviePlanarPoint = { x: 0, y: 0 };
  for (const { x, y } of area) {
    middle.x += x / area.length;
    middle.y += y / area.length;
  }
  const [outer, ...holes] = rings;
  return margin < -ENVIRONMENT_TOUCH ||
    (pointInPolygon(middle, outer!) &&
      !holes.some((hole): boolean => pointInPolygon(middle, hole)))
    ? margin
    : Number.NEGATIVE_INFINITY;
}
