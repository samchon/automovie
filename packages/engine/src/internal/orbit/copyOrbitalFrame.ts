import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Return an owned copy of an orbital boundary pose and its derivatives. */

export function copyOrbitalFrame(
  sample: IAutoMovieMotionFrameSample,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: AutoMovieEngineVector3.copy(sample.transform.position),
      rotation: AutoMovieEngineQuaternion.copy(sample.transform.rotation),
    },
    velocity: AutoMovieEngineVector3.copy(sample.velocity),
    angularVelocity: AutoMovieEngineVector3.copy(sample.angularVelocity),
    acceleration: AutoMovieEngineVector3.copy(sample.acceleration),
  };
}
