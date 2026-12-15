import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCorePlanarHull } from "../../math/optimization/AutoMovieCorePlanarHull";

/**
 * Prepare the convex hull of planted contacts projected onto world XZ.
 */
export function supportPreparePolygon(): (
  contacts: readonly IAutoMovieVector3[],
) => IAutoMovieVector3[] {
  const hull: (contacts: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieCorePlanarHull.prepareVertices("x", "z");
  return (contacts: readonly IAutoMovieVector3[]): IAutoMovieVector3[] =>
    hull(contacts).map(
      (vertex: IAutoMovieVector3): IAutoMovieVector3 => ({ ...vertex }),
    );
}
