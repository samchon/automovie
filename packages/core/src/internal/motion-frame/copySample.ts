import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { copyTransform } from "./copyTransform";

export function copySample(
  sample: IAutoMovieMotionFrameSample,
): IAutoMovieMotionFrameSample {
  return {
    transform: copyTransform(sample.transform),
    velocity: AutoMovieCoreVector3.copy(sample.velocity),
    angularVelocity: AutoMovieCoreVector3.copy(sample.angularVelocity),
    acceleration: AutoMovieCoreVector3.copy(sample.acceleration),
  };
}
