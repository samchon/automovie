import type { IAutoMovieVector3 } from "@automovie/interface";

import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { scale } from "../vectors/vector3";
import { resolveCenterOfMassFrequency } from "./resolveCenterOfMassFrequency";

export function prepareResolveCenterOfMassExtrapolate(
  length: number,
  gravity: number = STANDARD_GRAVITY,
): (com: IAutoMovieVector3, velocity: IAutoMovieVector3) => IAutoMovieVector3 {
  const factor: number =
    1 /
    resolveCenterOfMassFrequency(
      length,
      gravity,
    );
  return (
    com: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const offset: IAutoMovieVector3 = scale(
      velocity,
      factor,
    );
    offset.x = com.x + offset.x;
    offset.y = com.y + offset.y;
    offset.z = com.z + offset.z;
    return offset;
  };
}
