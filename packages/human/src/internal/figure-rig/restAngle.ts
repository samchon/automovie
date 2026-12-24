import { AutoMovieGeometryJointRomOperations } from "@automovie/geometry";
import type { AutoMovieClinicalAxis } from "@automovie/interface";

import { HUMANOID_REST_FRAMES } from "../humanoid-rom/HUMANOID_REST_FRAMES";


/** Degrees by which the T-pose is turned about an axis where its clinical value is 0. */
export function restAngle(
  bone: string,
  name: AutoMovieClinicalAxis,
): number {
  return AutoMovieGeometryJointRomOperations.prepareToRigAngle(HUMANOID_REST_FRAMES[bone]?.[name])(
    0,
  )!;
}
