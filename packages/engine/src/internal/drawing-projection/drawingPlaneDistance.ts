import type { IAutoMovieDrawingFrame, IAutoMovieVector3 } from "@automovie/interface";

import { dot as dotVector3 } from "../vectors/vector3/dot";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

export function drawingPlaneDistance(
  frame: IAutoMovieDrawingFrame,
  point: IAutoMovieVector3,
): number {
  return dotVector3(
    subtractVector3(point, frame.origin),
    frame.normal,
  );
}
