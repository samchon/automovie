import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { poseBones } from "../../posture/internal/poseBones";
import { humanBendChainTrunkPose } from "./humanBendChainTrunkPose";

/*
 * Prepare the trunk both arms of one posture are searched on. Returns the
 * reader of a posture's pose and the pose's collider segments, which every
 * search on it clears and none changes.
 */
export function prepareHumanBendTrunk(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanBend.ISolve["posture"],
) => IAutoMovieMotionHumanBend.ITrunk {
  return (
    posture: IAutoMovieMotionHumanBend.ISolve["posture"],
  ): IAutoMovieMotionHumanBend.ITrunk => {
    const pose: IAutoMoviePose = humanBendChainTrunkPose(body, posture);
    return {
      pose,
      profile: HumanColliderPlacement(body, poseBones(body, pose)),
    };
  };
}
