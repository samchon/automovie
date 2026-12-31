import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveMath64,
} from "@automovie/interface";

import { clone } from "./clone";

/** Place both handles on one chart without allocating scaled rate vectors. */
export function cubicFromHandles(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
  da: Readonly<AutoMovieVector3Tuple>,
  db: Readonly<AutoMovieVector3Tuple>,
  factor: number,
): IAutoMovieCurveMath64.Span {
  return [
    clone(a),
    [a[0] + da[0] * factor, a[1] + da[1] * factor, a[2] + da[2] * factor],
    [b[0] - db[0] * factor, b[1] - db[1] * factor, b[2] - db[2] * factor],
    clone(b),
  ];
}
