import { IAutoMovieVector3 } from "@automovie/interface";

import type { IBoundedPoint } from "./IBoundedPoint";
import { blend } from "./blend";
import { blendBounds } from "./blendBounds";

/**
 * Read approximate and bounded values for a world point.
 */
export function samplePoint(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  at: number,
): IBoundedPoint {
  return {
    value: {
      x: blend(a.x, b.x, at),
      y: blend(a.y, b.y, at),
      z: blend(a.z, b.z, at),
    },
    bounds: {
      x: blendBounds({ low: a.x, high: a.x }, { low: b.x, high: b.x }, at),
      y: blendBounds({ low: a.y, high: a.y }, { low: b.y, high: b.y }, at),
      z: blendBounds({ low: a.z, high: a.z }, { low: b.z, high: b.z }, at),
    },
  };
}
