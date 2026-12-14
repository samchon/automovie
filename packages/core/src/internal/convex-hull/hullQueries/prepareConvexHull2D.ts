import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareVertices } from "../planarHull/prepareVertices";
import { dedupeXZ } from "./dedupeXZ";

/**
 * Prepare a reader of a point set's convex hull on the XZ plane.
 *
 * `y` is ignored. The hull runs counter-clockwise by Andrew's monotone chain;
 * input order and convexity do not matter. Two or fewer distinct points, or
 * a collinear set's two extremes, come back as they are.
 */
export function prepareConvexHull2D(): (
  points: readonly IAutoMovieVector3[],
) => IAutoMovieVector3[] {
  const hullVerticesXZ: (
    points: readonly IAutoMovieVector3[],
  ) => IAutoMovieVector3[] = prepareVertices("x", "z");
  return (points: readonly IAutoMovieVector3[]): IAutoMovieVector3[] => {
    const unique: IAutoMovieVector3[] = dedupeXZ(points);
    if (unique.length <= 2) return unique;

    const hull: IAutoMovieVector3[] = hullVerticesXZ(unique);

    // All input points collinear: the chain collapses to the two extremes.
    return hull.length >= 3 ? hull : dedupeXZ(hull);
  };
}
