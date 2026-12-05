import type { IAutoMovieJointAxes } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

/** Copy each axis and preserve the presence of optional properties. */
export function copyJointAxes(input: IAutoMovieJointAxes): IAutoMovieJointAxes {
  return {
    flexion: AutoMovieEngineVector3.copy(input.flexion),
    abduction: AutoMovieEngineVector3.copy(input.abduction),
    twist: AutoMovieEngineVector3.copy(input.twist),
    ...(input.twistPlacement === undefined
      ? {}
      : { twistPlacement: input.twistPlacement }),
    ...(input.rotationOrder === undefined
      ? {}
      : { rotationOrder: input.rotationOrder }),
  };
}
