import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import {
  AutoMovieEngineKinematics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "../../perform/internal/IPreparedLimbGoal";
import { readPreparedLimb } from "../../perform/internal/readPreparedLimb";
import { displayHumanPosture } from "../../posture/internal/displayHumanPosture";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";

/*
 * The limb and digit goals that key postures hold, as tracks. Each key is fitted
 * once, as it is displayed, and read back: a limb as its wrist's or ankle's
 * frame with its swivel and twist, in the world or in the bone its goal is
 * attached to, and a digit as its bones' angles. The evaluator then closes each
 * limb on its frame at every sample.
 */
export function prepareHumanGoalTracks(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IHumanGoalKey[],
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const poses: readonly IAutoMoviePose[] = keys.map(
    (key: IHumanGoalKey): IAutoMoviePose => {
      context.work?.({
        kind: "fit",
        operation: "displayHumanPosture",
        command: "prepareHumanGoalTracks",
      });
      return displayHumanPosture(context.body, key.posture, context.entry.pose);
    },
  );
  const first: IAutoMovieMotionHumanPosture = keys[0]!.posture;
  return [
    ...LIMBS.flatMap(
      (limb: AutoMovieHumanLimb): IAutoMovieMotionHumanPreparedTrack[] => {
        const goal: IAutoMovieHumanLimbGoal | undefined = first.limbs[limb];
        return goal === undefined
          ? []
          : [limbTrack(context, limb, goal.on, keys, poses, from, to)];
      },
    ),
    ...(Object.keys(first.digits ?? {}) as AutoMovieHumanDigit[]).flatMap(
      (digit: AutoMovieHumanDigit): IAutoMovieMotionHumanPreparedTrack[] =>
        AutoMovieEngineKinematics.humanoidDigitBones(digit).map(
          (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack =>
            jointTrack(bone, keys, poses, from, to),
        ),
    ),
  ];
}

/*
 * One key posture.
 */
export interface IHumanGoalKey {
  /*
   * Whether it rests here or passes through.
   */
  type: "stop" | "pass";

  /*
   * The motion's second.
   */
  time: number;

  /*
   * The posture, its goals the same in every key.
   */
  posture: IAutoMovieMotionHumanPosture;
}

/*
 * One limb's frames at the keys.
 */
function limbTrack(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  on: AutoMovieHumanoidBone | undefined,
  keys: readonly IHumanGoalKey[],
  poses: readonly IAutoMoviePose[],
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedLimb {
  const goals: readonly IPreparedLimbGoal[] = poses.map(
    (pose: IAutoMoviePose): IPreparedLimbGoal =>
      held(context, limb, on, pose),
  );
  function scalar(
    read: "swivel" | "twist",
  ): IAutoMovieMotionHumanPreparedLimb["swivel"] {
    return prepareHumanCurve({
      type: "scalar",
      keys: keys.map(
        (
          key: IHumanGoalKey,
          i: number,
        ): AutoMovieEngineMotionKeyCurve.IKey => ({
          type: key.type,
          time: key.time,
          value: nearest(goals, read, i),
        }),
      ),
    });
  }
  return {
    type: "limb",
    limb,
    from,
    to,
    ...(on === undefined ? {} : { on }),
    position: prepareHumanCurve({
      type: "vector",
      keys: keys.map(
        (
          key: IHumanGoalKey,
          i: number,
        ): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
          type: key.type,
          time: key.time,
          value: goals[i]!.position,
        }),
      ),
    }),
    rotation: prepareHumanCurve({
      type: "rotation",
      keys: keys.map(
        (
          key: IHumanGoalKey,
          i: number,
        ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type: key.type,
          time: key.time,
          value: goals[i]!.rotation,
        }),
      ),
    }),
    swivel: scalar("swivel"),
    twist: scalar("twist"),
  };
}

/*
 * An angle of a goal in the turn nearest the first goal's, so the limb turns
 * through the smaller arc between keys.
 */
function nearest(
  goals: readonly IPreparedLimbGoal[],
  read: "swivel" | "twist",
  index: number,
): number {
  const first: number = goals[0]![read];
  const value: number = goals[index]![read];
  return (
    value - 2 * Math.PI * Math.round((value - first) / (2 * Math.PI))
  );
}

/*
 * The frame a displayed pose holds a limb's end in, in the world or in a bone's
 * frame, with its swivel and twist.
 */
function held(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  on: AutoMovieHumanoidBone | undefined,
  pose: IAutoMoviePose,
): IPreparedLimbGoal {
  const bones: IAutoMovieSkeletonPoseResolution.IReading =
    context.body.poseResolution.read(pose);
  const { chain, parent } = context.body.chains[limb]!;
  const goal: IPreparedLimbGoal = readPreparedLimb(
    context.body,
    limb,
    frameOf(bones, parent!),
    {
      upper: jointOf(pose, chain.upper),
      lower: jointOf(pose, chain.lower),
      end: jointOf(pose, chain.effector),
    },
  );
  return on === undefined
    ? goal
    : {
        ...goal,
        ...AutoMovieEngineRigidTransform.relative(frameOf(bones, on), goal),
      };
}

/*
 * One digit bone's angles at the keys.
 */
function jointTrack(
  bone: AutoMovieHumanoidBone,
  keys: readonly IHumanGoalKey[],
  poses: readonly IAutoMoviePose[],
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack {
  return prepareHumanJointTrack({
    from,
    to,
    bone,
    blend: "replace",
    angles: keys.map(
      (
        key: IHumanGoalKey,
        i: number,
      ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
        const joint: IAutoMovieJointPose = jointOf(poses[i]!, bone);
        return {
          type: key.type,
          time: key.time,
          value: {
            x: joint.flexion ?? 0,
            y: joint.abduction ?? 0,
            z: joint.twist ?? 0,
          },
        };
      },
    ),
  });
}

/*
 * One bone's frame in a placed pose.
 */
function frameOf(
  bones: IAutoMovieSkeletonPoseResolution.IReading,
  bone: AutoMovieHumanoidBone,
): IAutoMovieRigidTransform {
  const index: number = bones.index(bone);
  return {
    position: bones.position(index, { x: 0, y: 0, z: 0 }),
    rotation: bones.rotation(index, { x: 0, y: 0, z: 0, w: 1 }),
  };
}

/*
 * A pose's record of a bone, clinical zero when it leaves it out.
 */
function jointOf(
  pose: IAutoMoviePose,
  bone: AutoMovieHumanoidBone,
): IAutoMovieJointPose {
  return (
    pose.joints.find(
      (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
    ) ?? { bone, flexion: 0, abduction: 0, twist: 0 }
  );
}

/*
 * The four limbs.
 */
const LIMBS: readonly AutoMovieHumanLimb[] = [
  "leftLeg",
  "rightLeg",
  "leftArm",
  "rightArm",
];
