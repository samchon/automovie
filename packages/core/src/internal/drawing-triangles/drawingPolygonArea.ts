import type { IAutoMovieDrawingPoint } from "@automovie/interface";

import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";

export function drawingPolygonArea(
  polygon: readonly IAutoMovieDrawingPoint[],
): number {
  return Math.abs(measureDoubledPlanarArea(polygon)) / 2;
}
