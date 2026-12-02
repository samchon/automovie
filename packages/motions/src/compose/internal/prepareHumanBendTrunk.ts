import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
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
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return (
    posture: IAutoMovieMotionHumanBend.ISolve["posture"],
  ): IAutoMovieMotionHumanBend.ITrunk => {
    const pose: IAutoMoviePose = humanBendChainTrunkPose(body, posture);
    // The pose enters here once; each bone's first joint is read by its index.
    const joints: (IAutoMovieJointPose | undefined)[] = [];
    for (const joint of pose.joints) {
      const index: number = AutoMovieEngineBoneIndex[joint.bone];
      if (joints[index] === undefined) joints[index] = joint;
    }
    return {
      pose,
      joints,
      profile: place(posed(pose)),
    };
  };
}
