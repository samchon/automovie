import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Compute a world force or impulse moment about the body's centre of mass. */
export function readXpbdBodyPointMoment(
  point: IAutoMovieVector3,
  center: IAutoMovieVector3,
  vector: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.cross(
    AutoMovieEngineVector3.subtract(point, center),
    vector,
  );
}
