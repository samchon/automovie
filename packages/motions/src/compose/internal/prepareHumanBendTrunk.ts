import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanBendChainTrunkPose } from "../../internal/trunk-pose/prepareHumanBendChainTrunkPose";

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
  const poseOf: ReturnType<typeof prepareHumanBendChainTrunkPose> =
    prepareHumanBendChainTrunkPose(body);
  const trunk = prepareHumanBendTrunk.placed(body, profile);
  return (posture): IAutoMovieMotionHumanBend.ITrunk => trunk(poseOf(posture));
}

export namespace prepareHumanBendTrunk {
  /** Bind the elbow search's obstacle profile to a pose with its supports fitted. */
  export function placed(
    body: IAutoMovieMotionHumanBody,
    profile: boolean = true,
  ): (pose: IAutoMoviePose) => IAutoMovieMotionHumanBend.ITrunk {
    const posed = profile ? preparePoseBones(body) : undefined;
    const place = profile ? prepareHumanColliderPlacement(body) : undefined;
    return (pose): IAutoMovieMotionHumanBend.ITrunk => {
      // Keep the first joint record in the pose for each bone.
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
}
