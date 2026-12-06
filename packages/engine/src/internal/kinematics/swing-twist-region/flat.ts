import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot, scale, subtract } from "../../vectors/vector3";

/** Remove a vector's part along a unit axis. */
export function flat(
  v: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): IAutoMovieVector3 {
  return subtract(
    v,
    scale(axis, dot(v, axis)),
  );
}
