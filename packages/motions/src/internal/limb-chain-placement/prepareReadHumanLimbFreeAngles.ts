import type { AutoMovieEngineMotionKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanLimbRead } from "./IHumanLimbRead";
import { prepareHumanLimbPlacer } from "./prepareHumanLimbPlacer";
import { prepareReadHumanLimbRequest } from "./prepareReadHumanLimbRequest";

/**
 * The limb's joint angles at a swivel and branch before the range of motion
 * applies (`AutoMovieEngineMotionKinematics.fitHingedChainAtFree`: Tolani,
 * Goswami and Badler's theta_1 to
 * theta_7), with no placement: the request is a placement's own (`prepareHumanLimbAt`). A left limb is read
 * as the right limb of its mirror image, so its angles are that right limb's,
 * read against the right bone's range (the ranges are mirror images).
 * Parameter body: The performer's body.
 * Parameter limb: The limb.
 * Returns: The reader of the angles, clinical degrees, in the fit's frame, null
 * for a chain that is not hinged or is degenerate, from the pose before the
 * limb is placed, its goal, attached or not, whose point is the end joint's
 * target and whose rotation, if any, the end joint's, the swivel, degrees, in
 * the fit's seed frame (a left limb's in its mirror image), and the bend
 * branch, 0 or 1.
 */
export function prepareReadHumanLimbFreeAngles(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  swivel: number,
  branch: number,
) => AutoMovieEngineMotionKinematics.IHingedChainFreeFit | null {
  const read = prepareReadHumanLimbRequest(body, limb);
  const placerOf = prepareHumanLimbPlacer(body, limb);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    swivel: number,
    branch: number,
  ): AutoMovieEngineMotionKinematics.IHingedChainFreeFit | null => {
    const seen: IHumanLimbRead = read(pose, goal);
    return placerOf(seen).placer.free(seen.request, swivel, branch);
  };
}
