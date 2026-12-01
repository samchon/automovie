import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineTransform,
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

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import type { IHumanBendChainPrepared } from "./IHumanBendChainPrepared";
import type { IHumanBendChain } from "./IHumanBendChain";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";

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
  const pose: IAutoMoviePose = shared?.pose ?? trunkPose(body, posture);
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

/*
 * An arm chain prepared on a posture's trunk for the elbow search of
 * `AutoMovieMotionHumanBend`: the engine's two-bone preparation, the shoulder,
 * the arm's span, the rig's clinical axes and the pose's placed colliders the
 * arm must clear.
 */

/*
 * The source both arms of one trunk are prepared on: the posture's trunk as
 * a pose (`trunkPose`), and a workspace for its forward kinematics. The
 * caller passes it to `of` for each side, on the same body and posture.
 */
export function prepareHumanBendChain(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanBend.ISolve["posture"],
  resolution?: IAutoMoviePoseResolution.ISource,
): IHumanBendChainPrepared {
  return {
    pose: trunkPose(body, posture),
    resolution: prepareHumanPoseResolution(resolution),
    sides: new Set(),
  };
}

/*
 * The trunk an arm chain stands on: the posture's root and heading, and the
 * joints it sets resolved as the arm's fit resolves them (`resolveHumanPosture`
 * with no limb goal), so the shoulder the search reads and the trunk it clears
 * are the fitted posture's. A posture that sets no joints stands the trunk at
 * the rig's rest.
 */
function trunkPose(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanBend.ISolve["posture"],
): IAutoMoviePose {
  const pitch: number = posture.pitch ?? 0;
  const roll: number = posture.roll ?? 0;
  if (posture.joints !== undefined)
    return resolveHumanPosture(body, {
      root: { ...posture.root },
      yaw: posture.yaw,
      pitch,
      roll,
      joints: posture.joints,
      limbs: {},
    }).pose;
  return {
    skeleton: body.skeleton.id,
    root: AutoMovieEngineTransform.of(
      { ...posture.root },
      humanPostureHeading({ yaw: posture.yaw, pitch, roll }),
    ),
    joints: [],
  };
}
