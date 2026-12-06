import type { IAutoMovieDrawingFrame, IAutoMovieDrawingPoint, IAutoMovieVector3 } from "@automovie/interface";

import { dot as dotVector3 } from "../vectors/vector3/dot";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

export function projectDrawingPoint(
  frame: IAutoMovieDrawingFrame,
  point: IAutoMovieVector3,
): IAutoMovieDrawingPoint {
  const local: IAutoMovieVector3 = subtractVector3(
    point,
    frame.origin,
  );
  return {
    x: dotVector3(local, frame.right),
    y: dotVector3(local, frame.up),
  };
}
