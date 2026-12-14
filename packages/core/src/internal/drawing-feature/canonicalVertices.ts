import type { IAutoMovieDrawingTriangle } from "@automovie/interface";

import type { IWelded } from "./IWelded";
import { compareWeldedPoints } from "./compareWeldedPoints";
import { weldPoint } from "./weldPoint";

/*
 * The element's world vertices, welded and in one canonical order.
 *
 * Sorted numerically on the grid rather than left in emission order, so the
 * index a target stores means the same corner after the model's parts are
 * reordered; numeric rather than textual so `10` does not sort before `2`.
 */
export function canonicalVertices(
  triangles: readonly IAutoMovieDrawingTriangle[],
): IWelded[] {
  const unique: Map<string, IWelded> = new Map();
  for (const triangle of triangles)
    for (const corner of [triangle.a, triangle.b, triangle.c]) {
      const welded: IWelded = weldPoint(corner);
      unique.set(welded.key, welded);
    }
  return [...unique.values()].sort(compareWeldedPoints);
}
