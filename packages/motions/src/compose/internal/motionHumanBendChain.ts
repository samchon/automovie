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
  IAutoMoviePoseResolution,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import type { IHumanBendChainPrepared } from "./IHumanBendChainPrepared";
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
  source?: IHumanBendChainPrepared,
): IHumanBendChain | null {
  const shared: IHumanBendChainPrepared | undefined = source;
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    body.poseResolution.jointAxes;
  const pose: IAutoMoviePose = shared?.pose ?? humanBendChainTrunkPose(body, posture);
  const resolution: IAutoMoviePoseResolution.Getter =
    shared?.resolution ?? prepareHumanPoseResolution();
  if (shared !== undefined) shared.resolution = resolution;
  try {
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
      resolution(),
      body.poseResolution,
    );
    if (prepared === null) return null;
    let profile: readonly IAutoMovieMotionHumanColliders.IPlaced[] | undefined =
      shared?.profile;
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
      profile: (): readonly IAutoMovieMotionHumanColliders.IPlaced[] => {
        profile ??= HumanColliderPlacement(body, poseBones(body, pose));
        if (shared !== undefined) shared.profile = profile;
        return profile;
      },
    };
  } finally {
    if (shared !== undefined) {
      shared.sides.add(side);
      if (shared.sides.size === 2) shared.resolution = undefined;
    }
  }
}
