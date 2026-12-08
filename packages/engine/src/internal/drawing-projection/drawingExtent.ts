import type {
  IAutoMovieDrawing,
  IAutoMovieDrawingExtent,
} from "@automovie/interface";

import { placedPoints } from "./placedPoints";

export function drawingExtent(
  drawing: Pick<
    IAutoMovieDrawing,
    "lines" | "regions" | "openings" | "dimensions" | "annotations"
  >,
): IAutoMovieDrawingExtent | null {
  let minX: number = Number.POSITIVE_INFINITY;
  let minY: number = Number.POSITIVE_INFINITY;
  let maxX: number = Number.NEGATIVE_INFINITY;
  let maxY: number = Number.NEGATIVE_INFINITY;
  for (const point of placedPoints(drawing)) {
    if (point.x < minX) minX = point.x;
    if (point.y < minY) minY = point.y;
    if (point.x > maxX) maxX = point.x;
    if (point.y > maxY) maxY = point.y;
  }
  if (minX > maxX) return null;
  return { min: { x: minX, y: minY }, max: { x: maxX, y: maxY } };
}
