import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanJointTriple } from "../humanJointTriple";
import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import type { IArmBones } from "./IArmBones";
import { LEFT } from "./LEFT";
import { RIGHT } from "./RIGHT";
import { placeJoints } from "./placeJoints";
import { prepareWrist } from "./prepareWrist";
import { twist as twist2 } from "./twist";

/*
 * A hand held at a world attitude on the arm as it stands: what a carried or
 * lifted object's attitude asks of the hand.
 *
 * The upper arm stays as the posture places it. The wrist takes the asked
 * rotation first: its local turn is the forearm's world rotation and the hand's
 * rest undone from it, read back as clinical angles on the chart inside the
 * wrist's range and clamped to it (the engine's decomposition and clamp, the
 * last step of every limb fit). The wrist has no turn about the forearm's
 * length, so what the clamp leaves of that turn, the twist of the residual
 * about the forearm's axis (a swing-twist split), is added to the forearm's own
 * twist, clamped to its range, and the wrist is solved again on the turned
 * forearm. The forearm moves only by that residual, from its current twist: the
 * engine's distal-twist split hands the forearm a share of the whole rotation
 * from its rest instead, and a 14-degree swing asked of a carried glass turned
 * the forearm from -29 to its +90 end.
 */

/**
 * The posture with the arm written as joints, the hand turned to a world
 * rotation where the arm stands: the wrist first, the forearm's twist by what
 * the wrist cannot turn about the forearm's length. The body's rig and
 * canonical mappings remain unchanged during this synchronous solve; a later
 * call prepares their current values anew.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter preserveForearm: Keep a planned forearm's admitted twist. The
 * wrist may still take the part of the requested turn within its own range.
 * Returns: The reader, at the posture, its arm placed by its joints or its
 * goal, and the hand's world rotation asked, of the posture with that arm's
 * joints set and its goal removed.
 */
export function prepareHeld(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  preserveForearm: boolean = false,
): (
  posture: IAutoMovieMotionHumanPosture,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieMotionHumanPosture {
  const left: boolean = side === "left";
  const { upper, lower, hand }: IArmBones = left ? LEFT : RIGHT;
  const requested: readonly AutoMovieHumanoidBone[] = [upper, lower, hand];
  const upperAt: number = AutoMovieEngineBoneIndex[upper];
  const lowerAt: number = AutoMovieEngineBoneIndex[lower];
  const handAt: number = AutoMovieEngineBoneIndex[hand];
  const readWrist: ReturnType<typeof prepareWrist> = prepareWrist(body, hand);
  const clampForearm: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
      lower,
      body.skeleton,
    );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const resolveArm: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const armBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  function bones(at: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones {
    return armBones(resolveArm(at).pose);
  }
  return (
    posture: IAutoMovieMotionHumanPosture,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieMotionHumanPosture => {
    const pose: IAutoMoviePose = resolve(posture).pose;
    const placed: (IAutoMovieJointPose | undefined)[] = placeJoints(pose);
    const { leftArm, ...besideLeft }: IAutoMovieMotionHumanPosture["limbs"] =
    posture.limbs;
    const { rightArm, ...besideRight }: IAutoMovieMotionHumanPosture["limbs"] =
    posture.limbs;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = left
      ? besideLeft
      : besideRight;

  // An arm already written as joints keeps the shoulder it was written
  // with: only the forearm's twist and the wrist are this solve's. Read
  // back off the resolved pose, a planned arm's shoulder came out as
  // another reading of the three angles, and the frames before a hold
  // (where the attitude is held) showed the elbow 105 mm from where the
  // hold's own first frame (the plan's arm as written) shows it.
    const authored: readonly [number, number, number] | undefined =
    (left ? leftArm : rightArm) === undefined
      ? posture.joints[upper]
      : undefined;
    const shoulder: readonly [number, number, number] =
    authored ?? humanJointTriple(placed[upperAt]);
    function written(
    forearm: readonly [number, number, number],
    wrist: readonly [number, number, number],
  ): IAutoMovieMotionHumanPosture {
      return {
        ...posture,
        joints: {
          ...posture.joints,
          [upper]: shoulder,
          [lower]: forearm,
          [hand]: wrist,
        },
        limbs,
      };
    }
    const forearm: [number, number, number] = humanJointTriple(placed[lowerAt]);
    const first: [number, number, number] = readWrist(
      armBones(pose)[lowerAt]!.worldRotation,
      rotation,
    );
    if (preserveForearm) return written(forearm, first);

  // What the wrist leaves of the turn about the forearm's length.
    const shown: IAutoMovieResolvedBones = bones(written(forearm, first));
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        shown[handAt]!.worldPosition,
        shown[lowerAt]!.worldPosition,
      ),
    );
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      shown[handAt]!.worldRotation,
    );
    const residual: number = twist2(
      AutoMovieEngineQuaternion.multiply(rotation, turn),
      along,
    );
    if (Math.abs(residual) <= 1e-3) return written(forearm, first);

  // The forearm's clinical twist per degree about its axis, read off the
  // rig, and the forearm turned by the residual, clamped to its range.
    const nudged: IAutoMovieResolvedBones = bones(
      written([forearm[0], forearm[1], forearm[2] + 1], first),
    );
    const rate: number = twist2(
      AutoMovieEngineQuaternion.multiply(nudged[handAt]!.worldRotation, turn),
      along,
    );
    if (Math.abs(rate) <= 1e-6) return written(forearm, first);
    const turned: IAutoMovieJointPose = clampForearm({
      bone: lower,
      flexion: forearm[0],
      abduction: forearm[1],
      twist: forearm[2] + residual / rate,
    });
    const next: [number, number, number] = [
      forearm[0],
      forearm[1],
      turned.twist ?? forearm[2],
    ];
    return written(
      next,
      readWrist(bones(written(next, first))[lowerAt]!.worldRotation, rotation),
    );
  };
}
