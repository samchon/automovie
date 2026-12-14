import type { IAutoMovieDrawingPoint } from "@automovie/interface";

import { roundDrawingScalar } from "./roundDrawingScalar";

export function roundDrawingPoint(
  point: IAutoMovieDrawingPoint,
): IAutoMovieDrawingPoint {
  return {
    x: roundDrawingScalar(point.x),
    y: roundDrawingScalar(point.y),
  };
}
