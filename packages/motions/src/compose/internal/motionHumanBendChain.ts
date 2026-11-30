import { AutoMovieEngineHumanoidRestFrame, AutoMovieEngineTransform, AutoMovieEngineVector3, AutoMovieEngineMotionPlanting, AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanColliders } from "../../posture/internal/HumanColliders";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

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
  source?: motionHumanBendChain.IPrepared,
): motionHumanBendChain.IChain | null {
  const shared: motionHumanBendChain.IPrepared | undefined = source;
  const axes: ReturnType<typeof AutoMovieEngineKinematics.skeletonJointAxes> =
    body.poseResolution.jointAxes;
  const pose: IAutoMoviePose = shared?.pose ?? trunkPose(body, posture);
  const resolution: ReturnType<typeof prepareHumanPoseResolution> =
    shared?.resolution ?? prepareHumanPoseResolution();
  if (shared !== undefined) shared.resolution = resolution;
  try {
    const prepared: ReturnType<typeof AutoMovieEngineMotionPlanting.prepareChainPlant> = AutoMovieEngineMotionPlanting.prepareChainPlant(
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
        profile ??= HumanColliders.placed(body, poseBones(body, pose));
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
export namespace motionHumanBendChain {
  /*
   * One trunk both arm chains are prepared on in one synchronous bilateral
   * preparation: the trunk pose, the workspace its forward kinematics runs in
   * and the pose's colliders placed by the first side that reads them.
   */
  export interface IPrepared {
    /*
     * The trunk pose: the posture's root, heading and joints.
     */
    readonly pose: IAutoMoviePose;

    /*
     * The forward-kinematics workspace, dropped once both sides are prepared.
     */
    resolution: ReturnType<typeof prepareHumanPoseResolution> | undefined;

    /*
     * The sides prepared so far.
     */
    readonly sides: Set<AutoMovieHumanSide>;

    /*
     * The pose's collider segments placed in profile order, from the first
     * side that reads them; both sides read the same placement, which none
     * of them changes.
     */
    profile?: readonly IAutoMovieMotionHumanColliders.IPlaced[];
  }

  /*
   * An arm chain prepared on a posture's trunk.
   */
  export interface IChain {
    /*
     * The engine's preparation of the chain.
     */
    prepared: NonNullable<ReturnType<typeof AutoMovieEngineMotionPlanting.prepareChainPlant>>;

    /*
     * The shoulder joint, world metres.
     */
    shoulder: IAutoMovieVector3;

    /*
     * The arm's length from the shoulder to the wrist, metres.
     */
    span: number;

    /*
     * The rig's clinical axes by bone.
     */
    axes: ReturnType<typeof AutoMovieEngineKinematics.skeletonJointAxes>;

    /*
     * The hand's joint as the chain's pose holds it, the effector's current
     * articulation the fit's distal twist starts from
     * (`AutoMovieEngineMotionChainTwist.split`); null angles where the pose
     * leaves it at rest.
     */
    hand: IAutoMovieJointPose;

    /*
     * Every collider segment of the chain's pose placed, in profile order,
     * the arm's own at the pose's joints: the placement the tangle audit
     * reads, placed once on first use.
     */
    profile(): readonly IAutoMovieMotionHumanColliders.IPlaced[];
  }

  /*
   * The source both arms of one trunk are prepared on: the posture's trunk as
   * a pose (`trunkPose`), and a workspace for its forward kinematics. The
   * caller passes it to `of` for each side, on the same body and posture.
   */
  export function prepare(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanBend.ISolve["posture"],
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  ): IPrepared {
    return {
      pose: trunkPose(body, posture),
      resolution: prepareHumanPoseResolution(resolution),
      sides: new Set(),
    };
  }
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
    });
  return {
    skeleton: body.skeleton.id,
    root: AutoMovieEngineTransform.of(
      { ...posture.root },
      humanPostureHeading({ yaw: posture.yaw, pitch, roll }),
    ),
    joints: [],
  };
}
