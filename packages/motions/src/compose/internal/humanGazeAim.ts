import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { blendGazeJoint } from "./blendGazeJoint";
import { readHumanGazeBones } from "./readHumanGazeBones";
import { HUMAN_GAZE_SHARES } from "./HUMAN_GAZE_SHARES";
import type { IHumanGazeShares } from "./IHumanGazeShares";
import { humanGazeDirection } from "./humanGazeDirection";
import { splitHumanGaze } from "./splitHumanGaze";

/*
 * The posture with its gaze on a point: trunk and head blended toward their
 * shares by `weights`, then each eye solved exactly against the head it rides
 * and blended by its own weight.
 * Parameter body: The body.
 * Parameter posture: The posture without gaze.
 * Parameter point: The world point.
 * Parameter recruit: Which segments may join.
 * Parameter weights: How far each part has moved toward its share, each in [0,
 * 1].
 * Parameter resolution: Optional exact workspace borrowed only within this
 * synchronous gaze evaluation.
 * Parameter towards: Direction already computed from these exact body, posture
 * and point inputs; computed here when absent.
 * Parameter shares: The split's eye and head shares (`split`); `EYES` and
 * `HEAD.yaw` when absent.
 * Returns: The posture with the trunk, neck, head and eyes set; limb goals
 * unchanged.
 */
export function humanGazeAim(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
  recruit: IAutoMovieMotionHumanGaze.Recruit,
  weights: IAutoMovieMotionHumanGaze.IAimWeights,
  resolution?: IAutoMoviePoseResolution.ISource,
  towards?: IAutoMovieMotionHumanGaze.IDirectionResult,
  shares: IHumanGazeShares = HUMAN_GAZE_SHARES,
): IAutoMovieMotionHumanPosture {
  const read: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(resolution);
  const facingTarget: IAutoMovieMotionHumanGaze.IDirectionResult =
    towards ?? humanGazeDirection(body, posture, point, read);
  const parts: IAutoMovieMotionHumanGaze.ISplit = splitHumanGaze(
    facingTarget.yaw,
    facingTarget.pitch,
    recruit,
    shares,
  );
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...posture.joints,
  };

  // Trunk: twist added to whatever the action holds, in the chest's and the
  // lumbar spine's shares.
  addGazeTwist(
    joints,
    "chest",
    shares.thoracic * parts.trunk * weights.trunk,
  );
  addGazeTwist(joints, "spine", shares.lumbar * parts.trunk * weights.trunk);

  // Head and neck: the engine's range-aware split of one aim. The split
  // turns the head from where the neck and the head hold it at zero
  // angles, and a body's head at zero need not face where its pelvis
  // does (a carried head is pitched at rest and its standing posture
  // levels it). So the aim is given less what the head faces at zero, and
  // the head ends on its share of the target whatever the body's rest.
  const zeroed: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    readHumanGazeBones(
      body,
      posture,
      "head",
      {
        ...joints,
        neck: [0, 0, 0],
        head: [0, 0, 0],
      },
      read,
    );

  // Read the cervical share in the frame the head has at zero angles.
  const headFrame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(zeroed.get("hips")!.worldRotation),
      zeroed.get("head")!.worldRotation,
    ),
  );
  const headPitch: number = (parts.head.pitch * Math.PI) / 180;
  const headYaw: number = (parts.head.yaw * Math.PI) / 180;
  const cosine: number = Math.cos(headPitch);
  const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(headFrame, {
    x: cosine * Math.sin(headYaw),
    y: -Math.sin(headPitch),
    z: cosine * Math.cos(headYaw),
  });
  const chain: IAutoMovieJointPose[] = AutoMovieEngineKinematics.prepareGazeChainJoints(body.skeleton)(
    (Math.atan2(-facing.y, Math.hypot(facing.x, facing.z)) * 180) / Math.PI,
    (Math.atan2(facing.x, facing.z) * 180) / Math.PI,
  );
  let neck: IAutoMovieJointPose | undefined;
  let head: IAutoMovieJointPose | undefined;
  for (const joint of chain) {
    if (joint.bone === "neck" && neck === undefined) neck = joint;
    if (joint.bone === "head" && head === undefined) head = joint;
  }
  blendGazeJoint(
    joints,
    "neck",
    neck?.flexion ?? 0,
    0,
    neck?.twist ?? 0,
    weights.head,
  );
  blendGazeJoint(
    joints,
    "head",
    head!.flexion ?? 0,
    0,
    head!.twist ?? 0,
    weights.head,
  );

  // Eyes: each solved exactly in its head's frame, clamped to its range in
  // the range table (`AutoMovieEngineDefaultHumanoidRom`: its twist is the yaw, its
  // flexion the pitch).
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    readHumanGazeBones(body, posture, "eyes", joints, read);
  const headRotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    bones.get("head")!.worldRotation,
  );
  for (const eye of ["leftEye", "rightEye"] as const) {
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(
        headRotation,
        AutoMovieEngineVector3.subtract(point, bones.get(eye)!.worldPosition),
      ),
    );
    const range: IAutoMovieJointConstraint = AutoMovieEngineDefaultHumanoidRom[eye]!;
    // A target behind the eye is sought on the side the gaze turns to,
    // so one crossing straight behind does not swing the eye between its
    // limits.
    let toward: number = (Math.atan2(d.x, d.z) * 180) / Math.PI;
    if (Math.abs(toward) > 90 && toward * facingTarget.yaw < 0)
      toward -= 360 * Math.sign(toward);
    const yaw: number = Math.max(
      range.twist!.min,
      Math.min(range.twist!.max, toward),
    );
    const pitch: number = Math.max(
      range.flexion!.min,
      Math.min(
        range.flexion!.max,
        (Math.asin(Math.max(-1, Math.min(1, -d.y))) * 180) / Math.PI,
      ),
    );
    blendGazeJoint(joints, eye, pitch, 0, yaw, weights.eyes);
  }
  return { ...posture, joints };
}

/*
 * Add an axial twist to one joint, keeping its other two angles.
 */
function addGazeTwist(
  joints: IAutoMovieMotionHumanPosture["joints"],
  bone: AutoMovieHumanoidBone,
  twist: number,
): void {
  const base: readonly [number, number, number] = joints[bone] ?? ZERO;
  joints[bone] = [base[0], base[1], base[2] + twist];
}

/*
 * The angles of a bone the record holds none for.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];
