import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineVector3,
  AutoMovieEngineMotionPlanting,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import type { IHumanBendChain } from "./IHumanBendChain";

/*
 * An arm chain on a posture's trunk, or null when the rig has no such chain.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The arm's chain on the trunk of the body's posture, one for both
 * arms.
 */
export function prepareHumanBendChain(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (trunk: IAutoMovieMotionHumanBend.ITrunk) => IHumanBendChain | null {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    body.poseResolution.jointAxes;
  const left: boolean = side === "left";
  const hand: "leftHand" | "rightHand" = left ? "leftHand" : "rightHand";
  const index: number = AutoMovieEngineBoneIndex[hand];
  const chain: IAutoMoviePlantChain = left
    ? { upper: "leftUpperArm", lower: "leftLowerArm", effector: "leftHand" }
    : { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" };
  return (trunk: IAutoMovieMotionHumanBend.ITrunk): IHumanBendChain | null => {
    const pose: IAutoMoviePose = trunk.pose;
    const prepared: IAutoMoviePreparedChainPlant | null =
      AutoMovieEngineMotionPlanting.prepareChainPlant(
        {
          skeleton: body.skeleton,
          pose,
          chain,
          topology: body.topology,
          jointAxes: axes,
          restFrames: AutoMovieEngineHumanoidRestFrame,
        },
        body.poseResolution,
      );
    if (prepared === null) return null;
    return {
      prepared,
      shoulder: prepared.upper.worldPosition,
      span:
        AutoMovieEngineVector3.length(prepared.lowerOffset) +
        AutoMovieEngineVector3.length(prepared.effectorOffset),
      axes,
      hand: jointAt(pose, index) ?? {
        bone: hand,
        flexion: null,
        abduction: null,
        twist: null,
      },
      trunk,
    };
  };
}

/*
 * A pose's joint of the bone at an index, the first one it lists.
 */
function jointAt(
  pose: IAutoMoviePose,
  index: number,
): IAutoMovieJointPose | undefined {
  let joint: IAutoMovieJointPose | undefined;
  for (const one of pose.joints)
    if (joint === undefined && AutoMovieEngineBoneIndex[one.bone] === index)
      joint = one;
  return joint;
}
