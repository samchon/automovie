import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieMotionHumanBase as Base,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanJoints as Joints,
  IAutoMovieMotionHumanPose as Pose,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { supportLift } from "./supportLift";

export function supportPosture(
  key: Base.ISupportKey<string>,
  entry: ReadonlyMap<Bone, IAutoMovieJointPose>,
  bones: ReadonlyMap<Bone, Bone | null>,
  rig?: IRig,
  liftable = false,
) {
  if (key.angles?.length || key.centre || key.facing) return undefined;
  const mirrored: boolean = key.mirrored === true;
  const posture = key.posture;
  const share = supportLift(key);
  if (share !== 0 && (!liftable ||
    !rig?.stature ||
    rig.stature <= 0))
    return undefined;
  const lift = share === 0 ? 0 : share * rig!.stature!;
  // Detect overflow from scaling lift share by performer stature.
  if (Math3.overflowsBinary64(lift)) return undefined;
  let yaw = 0, pitch = 0, roll = 0;
  const joints: Joints.Angles = {};
  function set(
    bone: Bone,
    a?: Pose.Angle,
    b?: Pose.Angle,
    c?: Pose.Angle,
  ): boolean {
    if (a === undefined && b === undefined && c === undefined) return true;
    if (!bones.has(bone)) return false;
    const prior = entry.get(bone);
    const base = AutoMovieHumanoidRestFrame[bone];
    function angle(
      value: Pose.Angle | undefined,
      axis: "flexion" | "abduction" | "twist",
    ) {
      if (value === undefined)
        return prior?.[axis] ??
        base?.[axis]?.neutral ??
        0;
      if (typeof value === "number") return value;
      if (
        !("type" in
        value) ||
        value.type !== "jointRange" ||
        typeof value.share !== "number"
      )
        return undefined;
      const joint = rig?.skeleton?.bones.find((item) => item.bone === bone);
      if (!joint) return undefined;
      const range = (rig?.human
        ? Rom.readJointRomConstraint(bone, joint.constraint)
        : joint.constraint)?.[axis];
      if (!range) return undefined;
      const minimum = (value.share < 0) !== (value.toward === "minimum");
      return Math.abs(value.share) * (minimum ? range.min : range.max);
    }
    const values = [
      angle(a, "flexion"),
      angle(b, "abduction"),
      angle(c, "twist"),
    ] as const;
    if (
      values[0] === undefined ||
      values[1] === undefined ||
      values[2] === undefined ||
      // Detect arithmetic overflow in the composed clinical angle tuple norm.
      Math3.overflowsBinary64(Math.hypot(values[0], values[1], values[2]))
    )
      return false;
    joints[bone] = [values[0], values[1], values[2]];
    return true;
  }
  if (posture === "entered") {
    if (mirrored) {
      // Reflect the entered posture across the sagittal YZ plane.
      for (const [bone, pose] of entry) {
        const target = mirrorBone(bone);
        if (!bones.has(target)) return undefined;
        const base = AutoMovieHumanoidRestFrame[bone];
        const f = pose.flexion ?? base?.flexion?.neutral ?? 0;
        const a = pose.abduction ?? base?.abduction?.neutral ?? 0;
        const t = pose.twist ?? base?.twist?.neutral ?? 0;
        joints[target] =
          target === bone ? [f, a === 0 ? 0 : -a, t === 0 ? 0 : -t] : [f, a, t];
      }
    }
  } else if ("joints" in posture) {
    if (
      ("within" in posture &&
      posture.within !== undefined) ||
      ("upright" in posture &&
      posture.upright)
    )
      return undefined;
    const y = posture.yaw ?? 0, p = posture.pitch ?? 0, r = posture.roll ?? 0;
    if (typeof y !== "number" || typeof p !== "number" || typeof r !== "number")
      return undefined;
    yaw = mirrored ? (y === 0 ? 0 : -y) : y;
    pitch = p;
    roll = mirrored ? (r === 0 ? 0 : -r) : r;
    for (const bone of Object.keys(posture.joints) as Bone[]) {
      const value = posture.joints[bone];
      if (!value) continue;
      const target = mirrored ? mirrorBone(bone) : bone;
      const flipMidline = mirrored && target === bone;
      const f = "0" in value ? value[0] : value.flexion;
      const a = "0" in value ? value[1] : value.abduction;
      const t = "0" in value ? value[2] : value.twist;
      if (
        !set(target, f, flipMidline ? negateAngle(a) : a, flipMidline ? negateAngle(t) : t)
      )
        return undefined;
    }
  } else {
    const { trunk, both } = posture;
    const y = trunk?.yaw ?? 0;
    const r = trunk?.roll ?? 0;
    yaw = mirrored ? (y === 0 ? 0 : -y) : y;
    pitch = trunk?.pitch ?? 0;
    roll = mirrored ? (r === 0 ? 0 : -r) : r;
    if (trunk?.spine) {
      const [sf, sa, st] = trunk.spine;
      if (
        !set("spine", sf, mirrored ? negateAngle(sa) : sa, mirrored ? negateAngle(st) : st)
      )
        return undefined;
    }
    if (trunk?.chest) {
      const [cf, ca, ct] = trunk.chest;
      if (
        !set("chest", cf, mirrored ? negateAngle(ca) : ca, mirrored ? negateAngle(ct) : ct)
      )
        return undefined;
    }
    if (!set("neck", trunk?.neck)) return undefined;
    for (const side of ["left", "right"] as const) {
      const sourceSide = mirrored ? (side === "left" ? "right" : "left") : side;
      const limb = { ...both, ...posture[sourceSide] };
      if (
        !set(`${side}UpperLeg`, limb.hip, limb.spread, limb.turn) ||
        !set(`${side}LowerLeg`, limb.knee) ||
        !set(`${side}Foot`, limb.ankle) ||
        !set(`${side}Toes`, limb.toes) ||
        !set(`${side}Shoulder`, limb.protract, limb.shrug) ||
        !set(`${side}UpperArm`, limb.shoulder, limb.raise, limb.twist) ||
        !set(`${side}LowerArm`, limb.elbow) ||
        !set(`${side}Hand`, limb.wrist)
      )
        return undefined;
    }
  }
  // Detect arithmetic overflow in the resolved root Euler norm.
  if (Math3.overflowsBinary64(Math.hypot(yaw, pitch, roll))) return undefined;
  return { yaw, pitch, roll, joints, limbs: {}, root: { x: 0, y: lift, z: 0 } };
}

function mirrorBone(bone: Bone): Bone {
  if (bone.startsWith("left")) return `right${bone.slice(4)}` as Bone;
  if (bone.startsWith("right")) return `left${bone.slice(5)}` as Bone;
  return bone;
}

function negateAngle(value: Pose.Angle | undefined): Pose.Angle | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "number") return value === 0 ? 0 : -value;
  if ("share" in value && typeof value.share === "number")
    return { ...value, share: value.share === 0 ? 0 : -value.share };
  return value;
}
