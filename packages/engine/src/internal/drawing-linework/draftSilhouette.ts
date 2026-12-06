import type { AutoMovieDrawingRole, IAutoMovieDrawingFrame, IAutoMovieDrawingLine, IAutoMovieDrawingTriangle } from "@automovie/interface";

import type { IDrawable } from "./IDrawable";
import { clipDrawingTriangles } from "./clipDrawingTriangles";
import { draftEdge } from "./draftEdge";
import { drawingSilhouetteEdges } from "./drawingSilhouetteEdges";
import { onPlane } from "./onPlane";

/*
 * Draft a drawable's silhouette in one role, clipped unless it is overhead.
 */
export function draftSilhouette(
  lines: IAutoMovieDrawingLine[],
  drawable: IDrawable,
  role: AutoMovieDrawingRole,
  frame: IAutoMovieDrawingFrame,
  cut: boolean,
): void {
  const kept: readonly IAutoMovieDrawingTriangle[] =
    cut && role !== "overhead"
      ? clipDrawingTriangles(
          frame,
          drawable.triangles,
        )
      : drawable.triangles;
  for (const edge of drawingSilhouetteEdges(
    frame,
    kept,
  )) {
    // A silhouette edge in the cut plane is the boundary the clip created,
    // which the cut linework already draws.
    if (cut && onPlane(frame, edge.from) && onPlane(frame, edge.to)) continue;
    draftEdge(lines, drawable, role, frame, edge);
  }
}
