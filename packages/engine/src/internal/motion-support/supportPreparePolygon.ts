import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEnginePlanarHull } from "../../math/AutoMovieEnginePlanarHull";

/**
 * Prepare the convex hull of planted contacts projected onto world XZ.
 */
export function supportPreparePolygon(): (
  contacts: readonly IAutoMovieVector3[],
) => IAutoMovieVector3[] {
  const hull: (contacts: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEnginePlanarHull.prepareVertices("x", "z");
  return (contacts: readonly IAutoMovieVector3[]): IAutoMovieVector3[] =>
    hull(contacts).map(
      (vertex: IAutoMovieVector3): IAutoMovieVector3 => ({ ...vertex }),
    );
}
