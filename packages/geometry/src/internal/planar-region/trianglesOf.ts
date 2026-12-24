import type {
  IAutoMovieRegionRing,
  IAutoMovieVector2,
} from "@automovie/interface";

import { bridgeHoles } from "./bridgeHoles";
import { earClip } from "./earClip";

/**
 * Triangulate a canonical region without changing its point identities.
 *
 * The caller supplies finite, nonintersecting rings admitted by
 * canonicalRegion, with the outer ring counter-clockwise and holes clockwise.
 * Hole bridges are traversed in both directions and ears retain collinear
 * boundary subdivisions. The result is a flat counter-clockwise triangle index
 * array into points, or `null` where a ring crosses itself or another one by less than
 * canonicalRegion sees.
 */
export function trianglesOf(
  points: readonly IAutoMovieVector2[],
  rings: readonly IAutoMovieRegionRing[],
): number[] | null {
  const ring: number[] | null = bridgeHoles(points, rings);
  return ring && earClip(points, ring);
}
