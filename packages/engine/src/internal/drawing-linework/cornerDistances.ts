import type { IAutoMovieDrawingFrame, IAutoMovieDrawingTriangle } from "@automovie/interface";

import { drawingPlaneDistance } from "../drawing-projection/drawingPlaneDistance";

/*
 * Every triangle corner's signed distance from the cut plane.
 */
export function* cornerDistances(
  frame: IAutoMovieDrawingFrame,
  triangles: readonly IAutoMovieDrawingTriangle[],
): Generator<number, void, undefined> {
  for (const triangle of triangles) {
    yield drawingPlaneDistance(
      frame,
      triangle.a,
    );
    yield drawingPlaneDistance(
      frame,
      triangle.b,
    );
    yield drawingPlaneDistance(
      frame,
      triangle.c,
    );
  }
}
