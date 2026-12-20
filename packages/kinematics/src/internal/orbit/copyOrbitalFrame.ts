import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieMotionFrameSample } from "@automovie/interface";


/** Return an owned copy of an orbital boundary pose and its derivatives. */

export function copyOrbitalFrame(
  sample: IAutoMovieMotionFrameSample,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: AutoMovieGeometryVector3.copy(sample.transform.position),
      rotation: AutoMovieGeometryQuaternion.copy(sample.transform.rotation),
    },
    velocity: AutoMovieGeometryVector3.copy(sample.velocity),
    angularVelocity: AutoMovieGeometryVector3.copy(sample.angularVelocity),
    acceleration: AutoMovieGeometryVector3.copy(sample.acceleration),
  };
}
