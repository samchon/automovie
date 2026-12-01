import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";

/*
 * A bone's own convention, or the rig's fallback.
 */
export function readJointConvention(
  rig: IPreparedSkeletonRig,
  bone: AutoMovieHumanoidBone,
): IPreparedJointConvention {
  return rig.conventions[AutoMovieEngineBoneIndex[bone]] ?? rig.fallback;
}
