import type { IAutoMoviePlanarRegion, IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { mergeConvexPolygons } from "../model-form/mergeConvexPolygons";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";

/** Partition the footprint first, so no convex hull can bridge a hole or a reentrant corner. */
export function hostPrisms(
  plan: IAutoMoviePlanarRegion,
  ends: (p: IAutoMovieVector2) => readonly [IAutoMovieVector3, IAutoMovieVector3],
): IAutoMovieVector3[][] {
  const parts = triangulatePlanarParts(plan.outer, plan.holes ?? [], "Host cut");
  return parts.value.flatMap(({ points, triangles }) =>
    mergeConvexPolygons(points, triangles).map((loop) => loop.flatMap(ends)));
}
