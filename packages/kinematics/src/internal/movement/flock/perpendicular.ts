import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";


/** Choose a stable tangent when the target points exactly backward. */
export function perpendicular(v: Vector): Vector {
  return V.normalize(
    V.cross(v, Math.abs(v.y) < 0.9 ? V.create(0, 1, 0) : V.create(1, 0, 0)),
  );
}
