import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICurve } from "./ICurve";

export function prepareDoubled(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  vertical: number,
  length: number,
): ICurve {
  const descent: number =
    vertical < 0 ? length + (-length - vertical) / 2 : (length - vertical) / 2;
  const lowest: IAutoMovieVector3 = {
    x: from.x,
    y: from.y - descent,
    z: from.z,
  };
  return {
    length,
    taut: false,
    parameter: 0,
    lowest: { ...lowest },
    point: (distance: number): IAutoMovieVector3 =>
      distance <= 0
        ? { ...from }
        : distance >= length
          ? { ...to }
          : {
              x: lowest.x,
              y: lowest.y + Math.abs(distance - descent),
              z: lowest.z,
            },
    tangent: (distance: number): IAutoMovieVector3 => ({
      x: 0,
      y: distance < descent ? -1 : 1,
      z: 0,
    }),
  };
}
