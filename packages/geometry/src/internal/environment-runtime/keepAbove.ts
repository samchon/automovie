import type { IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";

import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import type { IPlanSlope } from "./IPlanSlope";
import { planHeight } from "./planHeight";

/** The part of a convex area over which a slope is not below zero. */
export function keepAbove(
  area: readonly IAutoMovieEnvironmentPlanPoint[],
  slope: IPlanSlope,
): IAutoMovieEnvironmentPlanPoint[] {
  return clipPlanarPolygonEdge(area, (p) => planHeight(slope, p), 0, (
    a,
    b,
    from,
    to,
  ) => {
    // An end on the border is kept already.
    if (from === 0 || to === 0) return undefined;
    const share: number = from / (from - to);
    return { x: a.x + (b.x - a.x) * share, z: a.z + (b.z - a.z) * share };
  });
}
