import type { IAutoMovieVector3 } from "@automovie/interface";

import { roundDrawingScalar } from "./roundDrawingScalar";

export function roundDrawingVector(
  vector: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: roundDrawingScalar(vector.x),
    y: roundDrawingScalar(vector.y),
    z: roundDrawingScalar(vector.z),
  };
}
