import type { IAutoMovieVector3 } from "@automovie/interface";

import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";
import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { separateCores } from "../shape-separation/separateCores";
import { dot } from "../vectors/vector3";
import type { IClearanceSolid } from "./IClearanceSolid";

/**
 * The greatest travel along a unit direction at which two convex solids keep a gap, or `null`
 * where one passes the other.
 *
 * Their distance is a convex function of the travel, and the way that parts them gives its
 * slope. So Newton's method from the far side never steps over the place, and between two
 * flat faces one step is exact. Where the distance does not fall on the way back, one passes
 * the other. Bounded at {@link MAX_STEPS} with a bracketed bisection fallback when Newton stalls.
 *
 * @param reach Bounds of the travel, whose greater one keeps the gap.
 * @param tolerance Distance tolerance in metres (defaults to `0.1 * PLACEMENT_ACCURACY`).
 * @param sharedWork Optional reusable separation workspace across multiple pairs.
 */
export function convexClearance(
  moving: IClearanceSolid,
  fixed: IClearanceSolid,
  direction: IAutoMovieVector3,
  gap: number,
  [low, high]: readonly [low: number, high: number],
  tolerance: number = DEFAULT_TOLERANCE,
  sharedWork?: ISeparationWorkspace,
): number | null {
  const work: ISeparationWorkspace =
    sharedWork ?? createSeparationWorkspace([moving.core, fixed.core]);
  const found: ISeparation = createSeparation();
  const still: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const place: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const scaleCoord: number = Math.max(
    Math.abs(high),
    Math.abs(moving.min.x),
    Math.abs(moving.min.y),
    Math.abs(moving.min.z),
    Math.abs(moving.max.x),
    Math.abs(moving.max.y),
    Math.abs(moving.max.z),
    Math.abs(fixed.min.x),
    Math.abs(fixed.min.y),
    Math.abs(fixed.min.z),
    Math.abs(fixed.max.x),
    Math.abs(fixed.max.y),
    Math.abs(fixed.max.z),
  );
  const rounding: number = ROUNDING * scaleCoord;
  const limit: number = Math.max(rounding, tolerance);
  const dx: number = direction.x;
  const dy: number = direction.y;
  const dz: number = direction.z;
  let travel: number = high;
  let bracketLow: number = low;
  let hasBracket: boolean = false;
  for (let step: number = 0; step < MAX_STEPS; ++step) {
    place[0] = dx * travel;
    place[1] = dy * travel;
    place[2] = dz * travel;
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
    if (left <= limit) {
      if (hasBracket && left < 0) {
        bracketLow = travel;
        travel = 0.5 * (bracketLow + high);
        continue;
      }
      return travel;
    }
    const slope: number = dot(found.normal, direction);
    if (slope <= 0) return null;
    const next: number = travel - left / slope;
    if (next < low - rounding) return null;
    if (next >= travel) return travel;
    if (step >= BISECT_AFTER) {
      // Bracketed fallback if curvature near a grazing tangent slows Newton convergence.
      const mid: number = 0.5 * (bracketLow + travel);
      if (mid <= bracketLow || mid >= travel) return hasBracket ? travel : null;
      place[0] = dx * mid;
      place[1] = dy * mid;
      place[2] = dz * mid;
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
      const midLeft: number = found.distance - gap;
      if (midLeft <= 0) {
        // True obstruction witness at mid: the first contact lies in [mid, travel].
        bracketLow = mid;
        hasBracket = true;
      } else if (dot(found.normal, direction) <= 0) {
        // Separated midpoint on the far side of the minimum: narrow bracketLow
        // without claiming an obstruction exists.
        bracketLow = mid;
      } else {
        if (midLeft <= limit) return mid;
        travel = mid;
      }
      if (travel - bracketLow <= limit) {
        if (hasBracket) return travel;
        place[0] = dx * travel;
        place[1] = dy * travel;
        place[2] = dz * travel;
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
        return found.distance - gap <= limit ? travel : null;
      }
      continue;
    }
    travel = next;
  }
  if (hasBracket) return travel;
  place[0] = dx * travel;
  place[1] = dy * travel;
  place[2] = dz * travel;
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
  return found.distance - gap <= limit ? travel : null;
}

/** The share of a coordinate that the distance of two placed solids may miss by rounding. */
const ROUNDING: number = 64 * Number.EPSILON;

/** Default distance tolerance derived from {@link PLACEMENT_ACCURACY}. */
const DEFAULT_TOLERANCE: number = 0.1 * PLACEMENT_ACCURACY;

/** Maximum Newton / bracketed fallback steps so clearance always terminates in bounded time. */
const MAX_STEPS: number = 72;

/** Newton steps before switching to bracketed bisection on grazing tangents. */
const BISECT_AFTER: number = 16;
