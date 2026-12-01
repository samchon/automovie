import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { authoredHumanTrunkPose } from "../../posture/internal/authoredHumanTrunkPose";
import { poseBones } from "../../posture/internal/poseBones";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * An arm's shoulder joint on a posture, world metres: the trunk's forward
 * kinematics alone, since the shoulder joint rides only the root and the
 * directly set joints.
 */
export function humanTrunkPoseShoulder(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const bone: AutoMovieHumanoidBone = `${side}UpperArm`;
  return poseBones(
    body,
    authoredHumanTrunkPose(body, posture, posture.joints),
    [bone],
  )[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
}
