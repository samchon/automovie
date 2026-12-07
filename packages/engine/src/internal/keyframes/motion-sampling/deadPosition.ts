import type { IAutoMovieVector3 } from "@automovie/interface";

import { add } from "../../vectors/vector3/add";
import { prepareLerp } from "../../vectors/vector3/prepareLerp";
import { scale } from "../../vectors/vector3/scale";

/** Dead-reckon a position by its velocity and blend toward `to` by `fade`. */
export function deadPosition(
  from: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  seconds: number,
  to: IAutoMovieVector3,
  fade: number,
): IAutoMovieVector3 {
  return prepareLerp(add(from, scale(velocity, seconds)), to)(fade);
}
