import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { create } from "../vectors/vector3/create";
import { copyOrbitAscentTransform } from "./copyOrbitAscentTransform";

/** Hold the nearest endpoint pose at rest outside the course. */
export function holdOrbitAscentFrame(
  transform: IAutoMovieMotionFrameSample["transform"],
): IAutoMovieMotionFrameSample {
  return {
    transform: copyOrbitAscentTransform(transform),
    velocity: create(),
    acceleration: create(),
    angularVelocity: create(),
  };
}
