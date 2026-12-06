import type { IAutoMovieDrawingTriangle } from "@automovie/interface";

import type { IWelded } from "./IWelded";
import type { IWeldedEdge } from "./IWeldedEdge";
import { compareWeldedPoints } from "./compareWeldedPoints";
import { weldPoint } from "./weldPoint";

/*
 * The element's welded undirected edges, in one canonical order.
 */
export function canonicalEdges(
  triangles: readonly IAutoMovieDrawingTriangle[],
): IWeldedEdge[] {
  const unique: Map<string, IWeldedEdge> = new Map();
  for (const triangle of triangles) {
    const corners: IWelded[] = [
      weldPoint(triangle.a),
      weldPoint(triangle.b),
      weldPoint(triangle.c),
    ];
    for (let index: number = 0; index < 3; ++index) {
      const from: IWelded = corners[index]!;
      const to: IWelded = corners[(index + 1) % 3]!;
      const forward: number = compareWeldedPoints(
        from,
        to,
      );
      if (forward === 0) continue;
      const ordered: IWeldedEdge =
        forward < 0 ? { from, to } : { from: to, to: from };
      unique.set(`${ordered.from.key}|${ordered.to.key}`, ordered);
    }
  }
  return [...unique.values()].sort(
    (left: IWeldedEdge, right: IWeldedEdge): number =>
      compareWeldedPoints(left.from, right.from) || compareWeldedPoints(left.to, right.to),
  );
}
