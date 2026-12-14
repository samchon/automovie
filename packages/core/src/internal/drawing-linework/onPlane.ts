import type {
  IAutoMovieDrawingFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DRAWING_EPSILON } from "../drawing-projection/DRAWING_EPSILON";
import { drawingPlaneDistance } from "../drawing-projection/drawingPlaneDistance";

/*
 * Whether a world point lies on the cut plane within tolerance.
 */
export function onPlane(
  frame: IAutoMovieDrawingFrame,
  point: IAutoMovieVector3,
): boolean {
  return (
    Math.abs(drawingPlaneDistance(frame, point)) <=
    DRAWING_EPSILON
  );
}
