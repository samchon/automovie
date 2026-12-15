import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";

/** Hold an orbital boundary pose with fresh zero motion channels. */

export function holdOrbitalFrame(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: AutoMovieCoreVector3.copy(position),
      rotation: AutoMovieCoreQuaternion.copy(rotation),
    },
    velocity: AutoMovieCoreVector3.create(0, 0, 0),
    angularVelocity: AutoMovieCoreVector3.create(0, 0, 0),
    acceleration: AutoMovieCoreVector3.create(0, 0, 0),
  };
}
