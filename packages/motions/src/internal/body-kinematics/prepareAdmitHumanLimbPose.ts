import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanPoseBones } from "./IHumanPoseBones";
import { preparePoseBones } from "./preparePoseBones";
import { NONE } from "./prepare-admit-human-limb-pose/NONE";

/**
 * Admit a whole pose in order.
 * Parameter body: The performer's body.
 * Returns: The admission of a whole pose.
 * What forward kinematics throws for the first malformed
 * record or root.
 */
export function prepareAdmitHumanLimbPose(
  body: IAutoMovieMotionHumanBody,
): (pose: IAutoMoviePose) => void {
  const admit: IHumanPoseBones = preparePoseBones(body, NONE);
  return (pose: IAutoMoviePose): void => {
    admit(pose);
  };
}
