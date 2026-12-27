import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { separateCores } from "../shape-separation/separateCores";
import { dot, scale } from "../vectors/vector3";
import type { IClearanceSolid } from "./IClearanceSolid";

/**
 * The greatest travel along a unit direction at which two convex solids keep a gap, or `null`
 * where one passes the other.
 *
 * Their distance is a convex function of the travel, and the way that parts them gives its
 * slope. So Newton's method from the far side never steps over the place, and between two
 * flat faces one step is exact. Where the distance does not fall on the way back, one passes
 * the other.
 *
 * @param reach Bounds of the travel, whose greater one keeps the gap.
 */
export function convexClearance(
  moving: IClearanceSolid, fixed: IClearanceSolid, direction: IAutoMovieVector3,
  gap: number, [low, high]: readonly [low: number, high: number],
): number | null {
  const work: ISeparationWorkspace = createSeparationWorkspace([
    moving.core,
    fixed.core,
  ]);
  const found: ISeparation = createSeparation();
  const still: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const place: Float64Array = Float64Array.from(still);
  const rounding: number = ROUNDING * Math.max(
    Math.abs(high),
    ...[moving, fixed].flatMap(({ min, max }) => [...Object.values(min), ...Object.values(max)].map(Math.abs)),
  );
  let travel: number = high;
  for (;;) {
    const { x, y, z }: IAutoMovieVector3 = scale(direction, travel);
    place[0] = x;
    place[1] = y;
    place[2] = z;
    separateCores(
      fixed.core,
      still,
      0,
      moving.core,
      place,
      0,
      Infinity,
      work,
      found,
    );
    const left: number = found.distance - gap;
    if (left <= rounding) return travel;
    const slope: number = dot(found.normal, direction);
    if (slope <= 0) return null;
    const next: number = travel - left / slope;
    if (next < low - rounding) return null;
    if (next >= travel) return travel;
    travel = next;
  }
}

/** The share of a coordinate that the distance of two placed solids may miss by rounding. */
const ROUNDING: number = 64 * Number.EPSILON;
