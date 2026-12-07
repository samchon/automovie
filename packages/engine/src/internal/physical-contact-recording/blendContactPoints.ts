import type { IAutoMovieVector3 } from "@automovie/interface";

import { add, scale } from "../vectors/vector3";

export function blendContactPoints(
  a: IAutoMovieVector3,
  first: number,
  b: IAutoMovieVector3,
  second: number,
): IAutoMovieVector3 {
  const total: number = first + second;
  return add(
    scale(a, first / total),
    scale(b, second / total),
  );
}
