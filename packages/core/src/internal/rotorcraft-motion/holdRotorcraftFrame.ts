import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 as V } from "../../math/algebra/AutoMovieCoreVector3";

/** Copy a held endpoint with fresh zero rates. */
export function holdRotorcraftFrame(
  frame: IAutoMovieMotionFrameSample,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: V.copy(frame.transform.position),
      rotation: AutoMovieCoreQuaternion.copy(frame.transform.rotation),
    },
    velocity: V.create(),
    angularVelocity: V.create(),
    acceleration: V.create(),
  };
}
