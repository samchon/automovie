import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { copyTransform } from "./copyTransform";

export function copySample(
  sample: IAutoMovieMotionFrameSample,
): IAutoMovieMotionFrameSample {
  return {
    transform: copyTransform(sample.transform),
    velocity: AutoMovieEngineVector3.copy(sample.velocity),
    angularVelocity: AutoMovieEngineVector3.copy(sample.angularVelocity),
    acceleration: AutoMovieEngineVector3.copy(sample.acceleration),
  };
}
