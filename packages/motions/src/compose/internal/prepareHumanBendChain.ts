import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import type { IHumanBendChainPrepared } from "./IHumanBendChainPrepared";
import { humanBendChainTrunkPose } from "./humanBendChainTrunkPose";

/*
 * An arm chain prepared on a posture's trunk for the elbow search of
 * `AutoMovieMotionHumanBend`: the engine's two-bone preparation, the shoulder,
 * the arm's span, the rig's clinical axes and the pose's placed colliders the
 * arm must clear.
 */

/*
 * The source both arms of one trunk are prepared on: the posture's trunk as
 * a pose (`trunkPose`), and a workspace for its forward kinematics. The
 * caller passes it to `of` for each side, on the same body and posture.
 */
export function prepareHumanBendChain(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanBend.ISolve["posture"],
  resolution?: IAutoMoviePoseResolution.ISource,
): IHumanBendChainPrepared {
  return {
    pose: humanBendChainTrunkPose(body, posture),
    resolution: prepareHumanPoseResolution(resolution),
    sides: new Set(),
  };
}
