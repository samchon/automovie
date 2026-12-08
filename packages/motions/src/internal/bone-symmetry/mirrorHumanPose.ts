import type { IAutoMoviePose } from "@automovie/interface";

import { mirrored as humanArmMirrorMirrored } from "../arm-trajectory/human-arm-mirror/mirrored";

/**
 * A limb's fit seen in the median plane's mirror: the pose, the goal, the limb
 * and the side each taken to the other side, so a left limb is solved as the
 * right limb of its mirror image (`fitHumanLimb`, `solveHumanLimbFit`) and a
 * fit and its mirror are one to the bit.
 *
 * A pose's mirror image in the median plane (`HumanArmMirror.mirrored`), its
 * own inverse.
 */
export function mirrorHumanPose(pose: IAutoMoviePose): IAutoMoviePose {
  return humanArmMirrorMirrored({ pose, others: [] }).pose;
}
