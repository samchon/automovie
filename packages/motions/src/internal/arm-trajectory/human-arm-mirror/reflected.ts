import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanArmObstacle } from "../kinematics/IHumanArmObstacle";
import { flip } from "./flip";
import { framed as humanArmMirrorFramed } from "./framed";
import { opposite as humanArmMirrorOpposite } from "./opposite";

/**
 * Another body's placed colliders reflected.
 * Parameter placed: The colliders.
 * Returns: Their mirror image.
 */
export function reflected(
  placed: IHumanArmObstacle,
): IHumanArmObstacle {
  return {
    ...humanArmMirrorFramed(placed),
    bone: humanArmMirrorOpposite(placed.bone),
    ...(placed.uncompressed === undefined
      ? {}
      : {
          uncompressed: placed.uncompressed.map(
            (bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone => humanArmMirrorOpposite(bone),
          ),
        }),
    ...(placed.boneProbes === undefined
      ? {}
      : { boneProbes: placed.boneProbes.map(flip) }),
  };
}
