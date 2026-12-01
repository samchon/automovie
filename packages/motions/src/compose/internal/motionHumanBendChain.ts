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
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import type { IHumanBendChain } from "./IHumanBendChain";

/*
 * An arm chain on a posture's trunk, or null when the rig has no such chain.
 * Parameter body: The body.
 * Parameter trunk: The trunk of the body's posture, one for both arms.
 * Parameter side: The arm.
 */
export function motionHumanBendChain(
  body: IAutoMovieMotionHumanBody,
  trunk: IAutoMovieMotionHumanBend.ITrunk,
  side: AutoMovieHumanSide,
): IHumanBendChain | null {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    body.poseResolution.jointAxes;
  const pose: IAutoMoviePose = trunk.pose;
  const prepared: IAutoMoviePreparedChainPlant | null =
    AutoMovieEngineMotionPlanting.prepareChainPlant(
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
    trunk,
  };
}
