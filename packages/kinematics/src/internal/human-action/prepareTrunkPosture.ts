import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Rom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import type { ITrunkBalanceState } from "./ITrunkBalanceState";
import { plantedLeg } from "./plantedLeg";

/** Place a sagittal stance and distribute the remaining clinical spinal angles. */
export function prepareTrunkPosture(rig: IRig, entered: readonly IAutoMovieJointPose[], bones: Bones) {
  const skeleton = rig.skeleton;
  if (!skeleton) return undefined;
  const hip = bones[Index.leftUpperLeg]?.worldPosition;
  const shin = bones[Index.leftLowerLeg]?.worldPosition;
  const foot = bones[Index.leftFoot]?.worldPosition;
  if (!hip || !shin || !foot) return undefined;
  const thigh = hip.y - shin.y, calf = shin.y - foot.y, height = thigh + calf;
  if (!(thigh > 0 && calf > 0 && Number.isFinite(height))) return undefined;

  const entry = new Map(entered.map((j) => [j.bone, j]));
  const rangeOf = (bone: Bone) => {
    const item = skeleton.bones.find((b) => b.bone === bone);
    return (item?.constraint ?? Rom[bone])?.flexion;
  };
  const spineRange = rangeOf("spine"), chestRange = rangeOf("chest");
  const spineEntry = entry.get("spine")?.flexion ?? 0;
  const chestEntry = entry.get("chest")?.flexion ?? 0;
  const turn = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const pivot: Vector = { x: 0, y: hip.y, z: hip.z };

  const baseJoints = entered.filter((j) =>
    j.bone !== "spine" && j.bone !== "chest" &&
    j.bone !== "leftUpperLeg" && j.bone !== "rightUpperLeg" &&
    j.bone !== "leftLowerLeg" && j.bone !== "rightLowerLeg" &&
    j.bone !== "leftFoot" && j.bone !== "rightFoot",
  );
  const spinePrior = entry.get("spine"), chestPrior = entry.get("chest");
  const a = spinePrior?.twist ?? 0, b = chestPrior?.twist ?? 0;
  const twistRange = (bone: Bone) => {
    const item = skeleton.bones.find((joint) => joint.bone === bone);
    const limits = item?.constraint ?? Rom[bone];
    return limits?.twistFlexed || limits?.swingTwist ? undefined : limits?.twist;
  };
  const spineTwist = twistRange("spine"), chestTwist = twistRange("chest");
  return function posture(state: ITrunkBalanceState, u: number) {
    const pitch = state.share === "spine" ? 0
      : state.share === "rhythm" && state.angleDeg > 0 ? 0.64 * state.angleDeg : state.angleDeg;
    const spineDelta = (state.angleDeg - pitch) * u;
    let spineVal = spineEntry, chestVal = chestEntry;
    if (spineDelta !== 0 && spineRange && chestRange) {
      const total = spineEntry + chestEntry + spineDelta;
      spineVal = Math.max(spineRange.min, total - chestRange.max,
        Math.min(spineRange.max, total - chestRange.min, spineEntry + (28 / 36) * spineDelta));
      chestVal = total - spineVal;
    }
    const twist = state.twistDeg ?? 0;
    let lumbar = 0;
    if (twist !== 0) {
      if (!spineTwist || !chestTwist) return undefined;
      const min = Math.max(spineTwist.min - a, twist - chestTwist.max + b);
      const max = Math.min(spineTwist.max - a, twist - chestTwist.min + b);
      if (!(min <= max)) return undefined;
      lumbar = Math.max(min, Math.min(max, 0.4 * twist));
    }
    const { tilt, dy, dz } = plantedLeg(thigh, calf, state.kneeDeg, state.ankleDeg, state.shiftZ, state.bendDeg ?? 0, u);
    const rotation = turn(pitch * u);
    const tilted = Q.rotateVector(rotation, pivot);
    const frame: Frame = { position: V.add(V.subtract(pivot, tilted), { x: 0, y: dy, z: dz }), rotation };
    const joints: IAutoMovieJointPose[] = [
      ...baseJoints,
      { bone: "spine", flexion: spineVal, abduction: spinePrior?.abduction ?? 0, twist: a + lumbar * u },
      { bone: "chest", flexion: chestVal, abduction: chestPrior?.abduction ?? 0, twist: b + (twist - lumbar) * u },
      { bone: "leftUpperLeg", flexion: (pitch + state.kneeDeg - state.ankleDeg) * u - tilt, abduction: 0, twist: 0 },
      { bone: "rightUpperLeg", flexion: (pitch + state.kneeDeg - state.ankleDeg) * u - tilt, abduction: 0, twist: 0 },
      { bone: "leftLowerLeg", flexion: state.kneeDeg * u, abduction: 0, twist: 0 },
      { bone: "rightLowerLeg", flexion: state.kneeDeg * u, abduction: 0, twist: 0 },
      { bone: "leftFoot", flexion: state.ankleDeg * u + tilt, abduction: 0, twist: 0 },
      { bone: "rightFoot", flexion: state.ankleDeg * u + tilt, abduction: 0, twist: 0 },
    ];
    return { frame, pose: { skeleton: skeleton!.id, root: null, joints } };
  };
}
