import type { IAutoMoviePhysicalHullFaces } from "@automovie/interface";

import { intersectInsetPlanes } from "./intersectInsetPlanes";
import { prepareInsetPlanes } from "./prepareInsetPlanes";

/**
 * Move every face of a convex hull inward by one distance and return the faces
 * that are left, or null where none encloses a volume.
 *
 * Each moved plane keeps the part of itself that lies behind all the others, so a
 * face that vanishes needs no case of its own. The faces that share a corner come
 * first. They leave a small polygon, and a ball about it or its corners tell that a
 * plane farther away does not reach it.
 */
export function insetHull(
  hull: Pick<IAutoMoviePhysicalHullFaces.IHull, "centre" | "faces" | "radius">, wall: number,
): Pick<IAutoMoviePhysicalHullFaces.IHull, "centre" | "faces"> | null {
  return intersectInsetPlanes(hull, prepareInsetPlanes(hull, wall));
}
