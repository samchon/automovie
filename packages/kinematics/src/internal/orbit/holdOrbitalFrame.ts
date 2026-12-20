import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";


/** Hold an orbital boundary pose with fresh zero motion channels. */

export function holdOrbitalFrame(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: AutoMovieGeometryVector3.copy(position),
      rotation: AutoMovieGeometryQuaternion.copy(rotation),
    },
    velocity: AutoMovieGeometryVector3.create(0, 0, 0),
    angularVelocity: AutoMovieGeometryVector3.create(0, 0, 0),
    acceleration: AutoMovieGeometryVector3.create(0, 0, 0),
  };
}
