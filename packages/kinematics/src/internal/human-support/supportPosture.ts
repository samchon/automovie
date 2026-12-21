import { AutoMovieGeometryJointRomOperations as Rom } from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBase as Base,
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
  if (key.angles?.length || key.centre || key.facing || key.mirrored) return undefined;
  const posture = key.posture;
  const share = supportLift(key);
  if (share !== 0 && (!liftable || !rig?.stature || !(rig.stature > 0))) return undefined;
  const lift = share === 0 ? 0 : share * rig!.stature!;
  if (!Number.isFinite(lift)) return undefined;
  let yaw = 0, pitch = 0, roll = 0;
  const joints: Joints.Angles = {};
  function set(bone: Bone, a?: Pose.Angle, b?: Pose.Angle, c?: Pose.Angle): boolean {
    if (a === undefined && b === undefined && c === undefined) return true;
    if (!bones.has(bone)) return false;
    const prior = entry.get(bone);
    const base = AutoMovieHumanoidRestFrame[bone];
    function angle(value: Pose.Angle | undefined, axis: "flexion" | "abduction" | "twist") {
      if (value === undefined) return prior?.[axis] ?? base?.[axis]?.neutral ?? 0;
      if (typeof value === "number") return value;
      if (!("type" in value) || value.type !== "jointRange" || typeof value.share !== "number") return undefined;
      const joint = rig?.skeleton?.bones.find((b) => b.bone === bone);
      if (!joint) return undefined;
      const range = (rig?.human ? Rom.readJointRomConstraint(bone, joint.constraint) : joint.constraint)?.[axis];
      if (!range) return undefined;
      const minimum = (value.share < 0) !== (value.toward === "minimum");
      return Math.abs(value.share) * (minimum ? range.min : range.max);
    }
    const values = [angle(a, "flexion"), angle(b, "abduction"), angle(c, "twist")] as const;
    if (typeof values[0] !== "number" || typeof values[1] !== "number" || typeof values[2] !== "number" ||
        !(Math.hypot(values[0], values[1], values[2]) <= Number.MAX_VALUE)) return false;
    joints[bone] = [values[0], values[1], values[2]];
    return true;
  }
  if (posture !== "entered") {
    if ("joints" in posture) {
      if (("within" in posture && posture.within !== undefined) || ("upright" in posture && posture.upright)) return undefined;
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
  return { yaw, pitch, roll, joints, limbs: {}, root: { x: 0, y: lift, z: 0 } };
}
