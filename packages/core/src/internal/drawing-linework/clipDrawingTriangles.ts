import type {
  IAutoMovieDrawingFrame,
  IAutoMovieDrawingTriangle,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DRAWING_EPSILON } from "../drawing-projection/DRAWING_EPSILON";
import { drawingPlaneDistance } from "../drawing-projection/drawingPlaneDistance";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import { prepareLerp as prepareLerpVector3 } from "../vectors/vector3/prepareLerp";

export function clipDrawingTriangles(
  frame: IAutoMovieDrawingFrame,
  triangles: readonly IAutoMovieDrawingTriangle[],
): IAutoMovieDrawingTriangle[] {
  const kept: IAutoMovieDrawingTriangle[] = [];
  for (const triangle of triangles) {
    let closed: boolean = false;
    const polygon: IAutoMovieVector3[] = clipPlanarPolygonEdge(
      [triangle.a, triangle.b, triangle.c],
      (corner: IAutoMovieVector3): number =>
        -drawingPlaneDistance(frame, corner),
      -DRAWING_EPSILON,
      // A corner kept within the tolerance in front of the plane leaves its
      // edge without a crossing.
      (
        from: IAutoMovieVector3,
        to: IAutoMovieVector3,
        da: number,
        db: number,
      ): IAutoMovieVector3 | undefined => {
        if (da * db >= 0) return undefined;
        closed ||= to === triangle.a;
        return prepareLerpVector3(from, to)(da / (da - db));
      },
    );
    // The clip visits the closing edge first; the fan starts at the first
    // corner and ends with that crossing.
    if (closed) polygon.push(polygon.shift()!);
    for (let index: number = 1; index + 1 < polygon.length; ++index)
      kept.push({
        a: polygon[0]!,
        b: polygon[index]!,
        c: polygon[index + 1]!,
      });
  }
  return kept;
}
