import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";

/**
 * Bind elbow search to a placed pose and its optional obstacle profile.
 *
 * Index the first joint record for each bone.
 */
export function prepareHumanBendTrunkPlaced(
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
