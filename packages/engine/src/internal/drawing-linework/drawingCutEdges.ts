import type {
  IAutoMovieDrawingEdge,
  IAutoMovieDrawingFrame,
  IAutoMovieDrawingTriangle,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DRAWING_EPSILON } from "../drawing-projection/DRAWING_EPSILON";
import { drawingPlaneDistance } from "../drawing-projection/drawingPlaneDistance";
import { prepareLerp as prepareLerpVector3 } from "../vectors/vector3/prepareLerp";

export function drawingCutEdges(
  frame: IAutoMovieDrawingFrame,
  triangles: readonly IAutoMovieDrawingTriangle[],
): IAutoMovieDrawingEdge[] {
  const edges: IAutoMovieDrawingEdge[] = [];
  for (const triangle of triangles) {
    const corners: IAutoMovieVector3[] = [triangle.a, triangle.b, triangle.c];
    const distances: number[] = corners.map(
      (corner: IAutoMovieVector3): number =>
        drawingPlaneDistance(frame, corner),
    );
    const above: boolean = distances.some(
      (value: number): boolean => value > DRAWING_EPSILON,
    );
    const below: boolean = distances.some(
      (value: number): boolean => value < -DRAWING_EPSILON,
    );
    if (!above || !below) continue;
    const hits: IAutoMovieVector3[] = [];
    for (let index: number = 0; index < 3; ++index) {
      const next: number = (index + 1) % 3;
      const da: number = distances[index]!;
      const db: number = distances[next]!;
      if (Math.abs(da) <= DRAWING_EPSILON) {
        hits.push(corners[index]!);
        continue;
      }
      if (da * db < 0)
        hits.push(
          prepareLerpVector3(
            corners[index]!,
            corners[next]!,
          )(da / (da - db)),
        );
    }
    edges.push({ from: hits[0]!, to: hits[1]! });
  }
  return edges;
}
