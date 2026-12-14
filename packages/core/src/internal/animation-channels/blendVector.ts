import type { IAutoMovieVector3 } from "@automovie/interface";

import { blendScalar } from "./linear-channels/blendScalar";

/**
 * Blend each coordinate linearly by `t`.
 *
 * Finite endpoints whose difference overflows are weighted before adding, as
 * channel interpolation does.
 */
export function blendVector(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  t: number,
): IAutoMovieVector3 {
  return {
    x: blendScalar(a.x, b.x, t),
    y: blendScalar(a.y, b.y, t),
    z: blendScalar(a.z, b.z, t),
  };
}
