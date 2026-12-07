import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGjkEnclosedVector } from "./IGjkEnclosedVector";
import { toGjkExactInterval } from "./toGjkExactInterval";

export function toGjkExactVector(point: IAutoMovieVector3): IGjkEnclosedVector {
  return [
    toGjkExactInterval(point.x),
    toGjkExactInterval(point.y),
    toGjkExactInterval(point.z),
  ];
}
