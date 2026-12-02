import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanBendChainTrunkPose } from "./humanBendChainTrunkPose";

/*
 * Prepare the trunk both arms of one posture are searched on. Returns the
 * reader of a posture's pose and the pose's collider segments, which every
 * search on it clears and none changes.
 */
export function prepareHumanBendTrunk(
  body: IAutoMovieMotionHumanBody,
  profile: boolean = true,
): (
  posture: IAutoMovieMotionHumanBend.ISolve["posture"],
) => IAutoMovieMotionHumanBend.ITrunk {
  const posed = profile ? preparePoseBones(body) : undefined;
  const place = profile ? prepareHumanColliderPlacement(body) : undefined;
  const poseOf: ReturnType<typeof prepareHumanBendChainTrunkPose> =
    prepareHumanBendChainTrunkPose(body);
  return (
    posture: IAutoMovieMotionHumanBend.ISolve["posture"],
  ): IAutoMovieMotionHumanBend.ITrunk => {
    const pose: IAutoMoviePose = poseOf(posture);
    // The pose enters here once; each bone's first joint is read by its index.
    const joints: (IAutoMovieJointPose | undefined)[] = [];
    for (const joint of pose.joints) {
      const index: number = AutoMovieEngineBoneIndex[joint.bone];
      if (joints[index] === undefined) joints[index] = joint;
    }
    return {
      pose,
      joints,
      profile: place === undefined ? [] : place(posed!(pose)),
    };
  };
}
