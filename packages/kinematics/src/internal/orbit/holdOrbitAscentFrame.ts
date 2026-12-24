import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { copyOrbitAscentTransform } from "./copyOrbitAscentTransform";

/** Hold the nearest endpoint pose at rest outside the course. */
export function holdOrbitAscentFrame(
  transform: IAutoMovieMotionFrameSample["transform"],
): IAutoMovieMotionFrameSample {
  return {
    transform: copyOrbitAscentTransform(transform),
    velocity: V.create(),
    acceleration: V.create(),
    angularVelocity: V.create(),
  };
}
