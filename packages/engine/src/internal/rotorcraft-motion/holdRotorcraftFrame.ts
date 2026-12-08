import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 as V } from "../../math/AutoMovieEngineVector3";

/** Copy a held endpoint with fresh zero rates. */
export function holdRotorcraftFrame(frame: IAutoMovieMotionFrameSample): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: V.copy(frame.transform.position),
      rotation: AutoMovieEngineQuaternion.copy(frame.transform.rotation),
    },
    velocity: V.create(),
    angularVelocity: V.create(),
    acceleration: V.create(),
  };
}
