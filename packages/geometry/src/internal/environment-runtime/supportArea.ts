import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";

/**
 * The outline of a site in its own frame, on which a thing may stand, or null for a site
 * without an area. The points of a support have no order, so their hull counts. A seat lies
 * behind its front edge, and the depth of a socket goes into it.
 */
export function supportArea(
  { kind, extent, outline, width, depth }: Pick<
    IAutoMovieAffordance,
    "kind" | "extent" | "outline" | "width" | "depth"
  >,
): readonly IAutoMovieVector3[] | null {
  if (extent && extent.length > 2) return prepareConvexHull2D()(extent).map(({ x, z }) => ({ x, y: 0, z }));
  if (outline && outline.length > 2) return outline;
  if (!width || !depth || kind === "socket") return null;
  const middle: number = kind === "seat" ? -depth / 2 : 0;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({
    x: x! * width / 2,
    y: 0,
    z: middle + z! * depth / 2,
  }));
}
