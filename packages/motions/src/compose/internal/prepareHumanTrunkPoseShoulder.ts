import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAuthoredHumanTrunkPose } from "../../posture/internal/prepareAuthoredHumanTrunkPose";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * An arm's shoulder joint on a posture, world metres: the trunk's forward
 * kinematics alone, since the shoulder joint rides only the root and the
 * directly set joints.
 */
export function prepareHumanTrunkPoseShoulder(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const bones: IHumanPoseBones = preparePoseBones(body, [
    side === "left" ? "leftUpperArm" : "rightUpperArm",
  ]);
  const shoulder: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;
  const authored: ReturnType<typeof prepareAuthoredHumanTrunkPose> =
    prepareAuthoredHumanTrunkPose(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    bones(authored(posture, posture.joints))[shoulder]!.worldPosition;
}
