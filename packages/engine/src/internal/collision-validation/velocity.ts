import { IAutoMovieVector3 } from "@automovie/interface";

import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

export function velocity(
  poses: readonly (readonly IAutoMovieVector3[])[],
  frame: number,
  prev: number,
  bone: number,
  rate: number,
): IAutoMovieVector3 {
  return scale(
    subtract(poses[frame]![bone]!, poses[prev]![bone]!),
    rate,
  );
}
