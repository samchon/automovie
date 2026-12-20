import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieMotionHumanJoints as Joints,
  IAutoMovieMotionHumanPose as Pose,
} from "@automovie/interface";

export function supportPosture(
  key: Base.ISupportKey<string>,
  entry: ReadonlyMap<Bone, IAutoMovieJointPose>,
  bones: ReadonlyMap<Bone, Bone | null>,
) {
  if (key.angles?.length || key.centre || key.facing || key.mirrored) return undefined;
  const posture = key.posture;
  let yaw = 0, pitch = 0, roll = 0;
  const joints: Joints.Angles = {};
  function set(bone: Bone, a?: Pose.Angle, b?: Pose.Angle, c?: Pose.Angle): boolean {
    if (a === undefined && b === undefined && c === undefined) return true;
    if (!bones.has(bone)) return false;
    const prior = entry.get(bone);
    const base = AutoMovieHumanoidRestFrame[bone];
    const values = [a ?? prior?.flexion ?? base?.flexion?.neutral ?? 0,
      b ?? prior?.abduction ?? base?.abduction?.neutral ?? 0,
      c ?? prior?.twist ?? base?.twist?.neutral ?? 0] as const;
    if (typeof values[0] !== "number" || typeof values[1] !== "number" || typeof values[2] !== "number" ||
        !(Math.hypot(values[0], values[1], values[2]) <= Number.MAX_VALUE)) return false;
    joints[bone] = [values[0], values[1], values[2]];
    return true;
  }
  if (posture !== "entered") {
    if ("joints" in posture) {
      if (("within" in posture && posture.within !== undefined) || ("upright" in posture && posture.upright) ||
          ("lift" in posture && posture.lift !== 0)) return undefined;
      const y = posture.yaw ?? 0, p = posture.pitch ?? 0, r = posture.roll ?? 0;
      if (typeof y !== "number" || typeof p !== "number" || typeof r !== "number") return undefined;
      yaw = y;
      pitch = p;
      roll = r;
      for (const bone of Object.keys(posture.joints) as Bone[]) {
        const value = posture.joints[bone];
        if (!value) continue;
        if (!("0" in value ? set(bone, value[0], value[1], value[2]) :
            set(bone, value.flexion, value.abduction, value.twist))) return undefined;
      }
    } else {
      const { trunk, both } = posture;
      if (trunk?.lift) return undefined;
      yaw = trunk?.yaw ?? 0;
      pitch = trunk?.pitch ?? 0;
      roll = trunk?.roll ?? 0;
      if ((trunk?.spine && !set("spine", ...trunk.spine)) || (trunk?.chest && !set("chest", ...trunk.chest)) ||
          !set("neck", trunk?.neck)) return undefined;
      for (const side of ["left", "right"] as const) {
        const limb = { ...both, ...posture[side] };
        if (!set(`${side}UpperLeg`, limb.hip, limb.spread, limb.turn) ||
            !set(`${side}LowerLeg`, limb.knee) || !set(`${side}Foot`, limb.ankle) ||
            !set(`${side}Toes`, limb.toes) || !set(`${side}Shoulder`, undefined, limb.shrug) ||
            !set(`${side}UpperArm`, limb.shoulder, limb.raise, limb.twist) ||
            !set(`${side}LowerArm`, limb.elbow) || !set(`${side}Hand`, limb.wrist)) return undefined;
      }
    }
  }
  if (!(Math.hypot(yaw, pitch, roll) <= Number.MAX_VALUE)) return undefined;
  return { yaw, pitch, roll, joints, limbs: {}, root: { x: 0, y: 0, z: 0 } };
}
