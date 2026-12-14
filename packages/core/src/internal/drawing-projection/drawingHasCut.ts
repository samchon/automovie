import type { AutoMovieDrawingProjection } from "@automovie/interface";

export function drawingHasCut(projection: AutoMovieDrawingProjection): boolean {
  return projection !== "elevation";
}
