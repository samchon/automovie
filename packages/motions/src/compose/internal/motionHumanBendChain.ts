import {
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
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import type { IHumanBendChain } from "./IHumanBendChain";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { humanBendChainTrunkPose } from "./humanBendChainTrunkPose";

/*
 * An arm chain on a posture's trunk, or null when the rig has no such chain.
 * Parameter body: The body.
 * Parameter posture: The root, the heading and the joints that bend the trunk;
 * an absent pitch or roll is 0, absent joints the rig's rest.
 * Parameter side: The arm.
 * Parameter source: The bilateral source prepare made for this body and posture,
 * when both arms are prepared together.
 * Returns: The chain, its pose's colliders placed on first use.
 */
export function motionHumanBendChain(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanBend.ISolve["posture"],
  side: AutoMovieHumanSide,
): IHumanBendChain | null {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    body.poseResolution.jointAxes;
  const pose: IAutoMoviePose = humanBendChainTrunkPose(body, posture);
    const prepared: IAutoMoviePreparedChainPlant | null = AutoMovieEngineMotionPlanting.prepareChainPlant(
      {
        skeleton: body.skeleton,
        pose,
        chain: {
          upper: `${side}UpperArm`,
          lower: `${side}LowerArm`,
          effector: `${side}Hand`,
        },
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
      hand: pose.joints.find(
        (joint: IAutoMovieJointPose): boolean => joint.bone === `${side}Hand`,
      ) ?? {
        bone: `${side}Hand`,
        flexion: null,
        abduction: null,
        twist: null,
      },
      pose,
    };
}
