import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Hold an orbital boundary pose with fresh zero motion channels. */

export function holdOrbitalFrame(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: AutoMovieEngineVector3.copy(position),
      rotation: AutoMovieEngineQuaternion.copy(rotation),
    },
    velocity: AutoMovieEngineVector3.create(0, 0, 0),
    angularVelocity: AutoMovieEngineVector3.create(0, 0, 0),
    acceleration: AutoMovieEngineVector3.create(0, 0, 0),
  };
}
