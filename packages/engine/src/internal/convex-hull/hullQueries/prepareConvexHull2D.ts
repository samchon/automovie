import { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEnginePlanarHull } from "../../../math/AutoMovieEnginePlanarHull";

/** Keep the first point at each XZ coordinate. */
function dedupeXZ(points: readonly IAutoMovieVector3[]): IAutoMovieVector3[] {
  return points.filter((p: IAutoMovieVector3, at: number): boolean => {
    let first: boolean = true;
    for (let before: number = 0; first && before < at; before++)
      first = points[before]!.x !== p.x || points[before]!.z !== p.z;
    return first;
  });
}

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
  ) => IAutoMovieVector3[] = AutoMovieEnginePlanarHull.prepareVertices(
    "x",
    "z",
  );
  return (points: readonly IAutoMovieVector3[]): IAutoMovieVector3[] => {
    const unique: IAutoMovieVector3[] = dedupeXZ(points);
    if (unique.length <= 2) return unique;

    const hull: IAutoMovieVector3[] = hullVerticesXZ(unique);

    // All input points collinear: the chain collapses to the two extremes.
    return hull.length >= 3 ? hull : dedupeXZ(hull);
  };
}
