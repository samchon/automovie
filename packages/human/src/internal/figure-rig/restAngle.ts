import { AutoMovieGeometryJointRomOperations } from "@automovie/geometry";
import type { AutoMovieClinicalAxis } from "@automovie/interface";

import { AutoMovieHumanoidRestFrame } from "../../rom/AutoMovieHumanoidRestFrame";

/** Degrees by which the T-pose is turned about an axis where its clinical value is 0. */
export function restAngle(
  bone: string,
  name: AutoMovieClinicalAxis,
): number {
  return AutoMovieGeometryJointRomOperations.prepareToRigAngle(AutoMovieHumanoidRestFrame[bone]?.[name])(
    0,
  )!;
}
