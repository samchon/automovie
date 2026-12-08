import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { reflect } from "./reflect";

export function reflectSample(
  sample: IAutoMovieMotionFrameSample,
  origin: IAutoMovieVector3,
  normal: IAutoMovieQuaternion,
): IAutoMovieMotionFrameSample {
  function mirrored(v: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(
        normal,
        2 * AutoMovieEngineVector3.dot(v, normal),
      ),
    );
  }
  return {
    transform: reflect(sample.transform, origin, normal),
    velocity: mirrored(sample.velocity),
    angularVelocity: AutoMovieEngineVector3.scale(
      mirrored(sample.angularVelocity),
      -1,
    ),
    acceleration: mirrored(sample.acceleration),
  };
}
