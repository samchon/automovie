import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreDefaultHumanoidRom,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_GAZE_SHARES } from "./HUMAN_GAZE_SHARES";
import type { IEyeAim } from "./IEyeAim";
import type { IHumanGazeShares } from "./IHumanGazeShares";
import { addGazeTwist } from "./addGazeTwist";
import { blendGazeJoint } from "./blendGazeJoint";
import { prepareEye } from "./prepareEye";
import { prepareHumanGazeBones } from "./prepareHumanGazeBones";
import { prepareHumanGazeDirection } from "./prepareHumanGazeDirection";
import { prepareSplitHumanGaze } from "./prepareSplitHumanGaze";

/**
 * The posture with its gaze on a point: trunk and head blended toward their
 * shares by `weights`, then each eye solved exactly against the head it rides
 * and blended by its own weight.
 * Parameter body: The body.
 * Parameter recruit: Which segments may join.
 * Parameter shares: The split's eye and head shares (`split`); `EYES` and
 * `HEAD.yaw` when absent.
 * Returns: The reader of the posture with the trunk, neck, head and eyes set,
 * limb goals unchanged, from the posture without gaze, the world point, how far
 * each part has moved toward its share, each in [0, 1], and the direction
 * already computed from these exact body, posture and point inputs, computed
 * here when absent.
 */
export function prepareHumanGazeAim(
  body: IAutoMovieMotionHumanBody,
  recruit: IAutoMovieMotionHumanGaze.Recruit,
  shares: IHumanGazeShares = HUMAN_GAZE_SHARES,
): (
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
  weights: IAutoMovieMotionHumanGaze.IAimWeights,
  towards?: IAutoMovieMotionHumanGaze.IDirectionResult,
) => IAutoMovieMotionHumanPosture {
  const direction: ReturnType<typeof prepareHumanGazeDirection> =
    prepareHumanGazeDirection(body);
  const split: ReturnType<typeof prepareSplitHumanGaze> = prepareSplitHumanGaze(
    recruit,
    shares,
  );
  const headOf: ReturnType<typeof prepareHumanGazeBones> =
    prepareHumanGazeBones(body, "head");
  const eyesOf: ReturnType<typeof prepareHumanGazeBones> =
    prepareHumanGazeBones(body, "eyes");
  const chainOf: ReturnType<
    typeof AutoMovieCoreKinematics.prepareGazeChainJoints
  > = AutoMovieCoreKinematics.prepareGazeChainJoints(body.skeleton);
  const leftEyeAt: ReturnType<typeof prepareEye> = prepareEye(
    AutoMovieCoreBoneIndex.leftEye,
    AutoMovieCoreDefaultHumanoidRom.leftEye!,
  );
  const rightEyeAt: ReturnType<typeof prepareEye> = prepareEye(
    AutoMovieCoreBoneIndex.rightEye,
    AutoMovieCoreDefaultHumanoidRom.rightEye!,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    weights: IAutoMovieMotionHumanGaze.IAimWeights,
    towards?: IAutoMovieMotionHumanGaze.IDirectionResult,
  ): IAutoMovieMotionHumanPosture => {
    const facingTarget: IAutoMovieMotionHumanGaze.IDirectionResult =
      towards ?? direction(posture, point);
    const parts: IAutoMovieMotionHumanGaze.ISplit = split(
      facingTarget.yaw,
      facingTarget.pitch,
    );

    // Trunk: twist added to whatever the action holds, in the chest's and the
    // lumbar spine's shares.
    const trunk: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
      chest: addGazeTwist(
        posture.joints.chest,
        shares.thoracic * parts.trunk * weights.trunk,
      ),
      spine: addGazeTwist(
        posture.joints.spine,
        shares.lumbar * parts.trunk * weights.trunk,
      ),
    };

    // Head and neck: the engine's range-aware split of one aim. The split
    // turns the head from where the neck and the head hold it at zero
    // angles, and a body's head at zero need not face where its pelvis
    // does (a carried head is pitched at rest and its standing posture
    // levels it). So the aim is given less what the head faces at zero, and
    // the head ends on its share of the target whatever the body's rest.
    const zeroed: IAutoMovieResolvedBones = headOf(posture, {
      ...trunk,
      neck: [0, 0, 0],
      head: [0, 0, 0],
    });

    // Read the cervical share in the frame the head has at zero angles.
    const headFrame: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.inverse(
          zeroed[AutoMovieCoreBoneIndex.hips]!.worldRotation,
        ),
        zeroed[AutoMovieCoreBoneIndex.head]!.worldRotation,
      ),
    );
    const headPitch: number = (parts.head.pitch * Math.PI) / 180;
    // The frame starts at the hips, so the head faces its own share beyond the
    // turn the trunk already carries it through.
    const headYaw: number =
      ((parts.trunk * weights.trunk + parts.head.yaw) * Math.PI) / 180;
    const cosine: number = Math.cos(headPitch);
    const facing: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      headFrame,
      {
        x: cosine * Math.sin(headYaw),
        y: -Math.sin(headPitch),
        z: cosine * Math.cos(headYaw),
      },
    );
    const chain: IAutoMovieJointPose[] = chainOf(
      (Math.atan2(-facing.y, Math.hypot(facing.x, facing.z)) * 180) / Math.PI,
      (Math.atan2(facing.x, facing.z) * 180) / Math.PI,
    );
    // The chain is the neck, where it carries anything, then the head: the
    // joints of the aim pose, parent first (`prepareGazeChainJoints`).
    const head: IAutoMovieJointPose = chain[chain.length - 1]!;
    const neck: IAutoMovieJointPose | undefined =
      chain.length === 2 ? chain[0] : undefined;
    const turned: IAutoMovieMotionHumanPosture["joints"] = {
      ...trunk,
      neck: blendGazeJoint(
        trunk.neck,
        neck?.flexion ?? 0,
        0,
        neck?.twist ?? 0,
        weights.head,
      ),
      head: blendGazeJoint(
        trunk.head,
        head.flexion ?? 0,
        0,
        head.twist ?? 0,
        weights.head,
      ),
    };

    // Eyes: each solved exactly in its head's frame, clamped to its range in
    // the range table (`AutoMovieCoreDefaultHumanoidRom`: its twist is the yaw, its
    // flexion the pitch).
    const bones: IAutoMovieResolvedBones = eyesOf(posture, turned);
    const headRotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
      bones[AutoMovieCoreBoneIndex.head]!.worldRotation,
    );
    const left: IEyeAim = leftEyeAt(
      bones,
      headRotation,
      point,
      facingTarget.yaw,
    );
    const right: IEyeAim = rightEyeAt(
      bones,
      headRotation,
      point,
      facingTarget.yaw,
    );
    return {
      ...posture,
      joints: {
        ...turned,
        leftEye: blendGazeJoint(
          turned.leftEye,
          left.pitch,
          0,
          left.yaw,
          weights.eyes,
        ),
        rightEye: blendGazeJoint(
          turned.rightEye,
          right.pitch,
          0,
          right.yaw,
          weights.eyes,
        ),
      },
    };
  };
}
