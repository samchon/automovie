import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";

/** Return an owned copy of an orbital boundary pose and its derivatives. */

export function copyOrbitalFrame(
  sample: IAutoMovieMotionFrameSample,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: AutoMovieCoreVector3.copy(sample.transform.position),
      rotation: AutoMovieCoreQuaternion.copy(sample.transform.rotation),
    },
    velocity: AutoMovieCoreVector3.copy(sample.velocity),
    angularVelocity: AutoMovieCoreVector3.copy(sample.angularVelocity),
    acceleration: AutoMovieCoreVector3.copy(sample.acceleration),
  };
}
