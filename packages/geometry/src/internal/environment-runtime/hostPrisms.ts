import type { IAutoMoviePlanarRegion, IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { mergeConvexPolygons } from "../model-form/mergeConvexPolygons";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";

/** Partition the footprint first, so no convex hull can bridge a hole or a reentrant corner. */
export function hostPrisms(
  plan: IAutoMoviePlanarRegion,
  ends: (p: IAutoMovieVector2) => readonly [IAutoMovieVector3, IAutoMovieVector3],
): IAutoMovieVector3[][] {
  const [a, b, c, d] = plan.outer;
  if (!plan.holes?.length && plan.outer.length === 4 && a && b && c && d &&
      ((a.x === b.x && c.x === d.x && b.y === c.y && d.y === a.y) ||
       (a.y === b.y && c.y === d.y && b.x === c.x && d.x === a.x)) &&
      a.x !== c.x && a.y !== c.y) return [plan.outer.flatMap(ends)];
  const parts = triangulatePlanarParts(plan.outer, plan.holes ?? [], "Host cut");
  return parts.value.flatMap(({ points, triangles }) =>
    mergeConvexPolygons(points, triangles).map((loop) => loop.flatMap(ends)));
}
