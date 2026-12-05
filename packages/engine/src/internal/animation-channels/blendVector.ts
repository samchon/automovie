import type { IAutoMovieVector3 } from "@automovie/interface";

import { canBlendDifference } from "./linear-channels/canBlendDifference";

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
    x: blend(a.x, b.x, t),
    y: blend(a.y, b.y, t),
    z: blend(a.z, b.z, t),
  };
}

function blend(start: number, end: number, t: number): number {
  const difference: number = end - start;
  return canBlendDifference(start, end, difference)
    ? start + difference * t
    : (1 - t) * start + t * end;
}
