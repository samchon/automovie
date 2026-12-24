import type { IAutoMovieJointAxes } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";

const copy = AutoMovieGeometryVector3.copy;

/** Copy each axis and preserve the presence of optional properties. */
export function copyJointAxes(input: IAutoMovieJointAxes): IAutoMovieJointAxes {
  return {
    flexion: copy(input.flexion),
    abduction: copy(input.abduction),
    twist: copy(input.twist),
    ...(input.twistPlacement === undefined
      ? {}
      : { twistPlacement: input.twistPlacement }),
    ...(input.rotationOrder === undefined
      ? {}
      : { rotationOrder: input.rotationOrder }),
  };
}
