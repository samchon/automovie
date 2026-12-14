import type {
  IAutoMovieDrawingFrame,
  IAutoMovieDrawingTriangle,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DRAWING_EPSILON } from "../drawing-projection/DRAWING_EPSILON";
import { drawingPlaneDistance } from "../drawing-projection/drawingPlaneDistance";
import { prepareLerp as prepareLerpVector3 } from "../vectors/vector3/prepareLerp";

export function clipDrawingTriangles(
  frame: IAutoMovieDrawingFrame,
  triangles: readonly IAutoMovieDrawingTriangle[],
): IAutoMovieDrawingTriangle[] {
  const kept: IAutoMovieDrawingTriangle[] = [];
  for (const triangle of triangles) {
    const corners: IAutoMovieVector3[] = [triangle.a, triangle.b, triangle.c];
    const distances: number[] = corners.map(
      (corner: IAutoMovieVector3): number =>
        drawingPlaneDistance(frame, corner),
    );
    const polygon: IAutoMovieVector3[] = [];
    for (let index: number = 0; index < 3; ++index) {
      const next: number = (index + 1) % 3;
      const da: number = distances[index]!;
      const db: number = distances[next]!;
      if (da <= DRAWING_EPSILON) polygon.push(corners[index]!);
      if (da * db < 0)
        polygon.push(
          prepareLerpVector3(
            corners[index]!,
            corners[next]!,
          )(da / (da - db)),
        );
    }
    for (let index: number = 1; index + 1 < polygon.length; ++index)
      kept.push({
        a: polygon[0]!,
        b: polygon[index]!,
        c: polygon[index + 1]!,
      });
  }
  return kept;
}
