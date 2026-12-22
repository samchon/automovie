import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  type AutoMovieGeometryKinematicsTypes as Types,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

type Rate = Types.IAutoMovieGeometryKinematicsBoneRate;

const ZERO: Vector = { x: 0, y: 0, z: 0 };

/**
 * How every bone of a posed body moves while its joints turn and its root
 * stands, in the axes of the root.
 *
 * Each bone takes the motion of its parent at its own origin and adds the turn
 * of its own joint, whose clinical rotations come off from distal to proximal
 * (Pinocchio b4a22836a550 include/pinocchio/src/algorithm/frames.hxx:72-98,
 * unittest/frames.cpp:153-180).
 */
export function prepareBoneRates(skeleton: IAutoMovieSkeleton): (
  bones: IAutoMovieResolvedBones,
  joints: readonly IAutoMovieJointPose[],
  rates: readonly IAutoMovieJointPose[],
) => (Rate | undefined)[] {
  const items: ReadonlyMap<Bone, IAutoMovieBone> = new Map(skeleton.bones.map((item) => [item.bone, item]));
  const ordered: Set<IAutoMovieBone> = new Set();
  function visit(item: IAutoMovieBone): void {
    const parent: IAutoMovieBone | undefined = item.parent ? items.get(item.parent) : undefined;
    if (parent && !ordered.has(parent)) visit(parent);
    ordered.add(item);
  }
  for (const item of skeleton.bones) visit(item);

  return (bones, joints, rates) => {
    const angles: ReadonlyMap<Bone, IAutoMovieJointPose> = new Map(joints.map((joint) => [joint.bone, joint]));
    const turning: ReadonlyMap<Bone, IAutoMovieJointPose> = new Map(rates.map((joint) => [joint.bone, joint]));
    const result: (Rate | undefined)[] = [];
    for (const item of ordered) {
      const { bone, parent } = item;
      const placed = bones[Index[bone]];
      if (!placed) continue;
      const base: Rate | undefined = parent ? result[Index[parent]] : undefined;
      const linear: Vector = base && parent ? V.add(base.linear, V.cross(base.angular,
        V.subtract(placed.worldPosition, bones[Index[parent]]!.worldPosition))) : ZERO;
      let angular: Vector = base?.angular ?? ZERO;
      const rate: IAutoMovieJointPose | undefined = turning.get(bone);
      if (rate && (rate.flexion || rate.abduction || rate.twist)) {
        const joint: IAutoMovieJointPose | undefined = angles.get(bone);
        const axes = item.axes ?? AutoMovieGeometryHumanoidJointAxes[bone] ?? AutoMovieGeometryDefaultJointAxes;
        const rest = AutoMovieHumanoidRestFrame[bone];
        const order = axes.rotationOrder === "flexion-abduction-twist" ? ["twist", "abduction", "flexion"] as const
          : axes.twistPlacement === "distal" ? ["twist", "flexion", "abduction"] as const
          : ["flexion", "abduction", "twist"] as const;
        let rotation = placed.worldRotation;
        for (const axis of order) {
          const direction: Vector = V.normalize(axes[axis]);
          const sign: number = rest?.[axis]?.sign ?? 1;
          const neutral: number = rest?.[axis]?.neutral ?? 0;
          angular = V.addScaled(angular, Q.rotateVector(rotation, direction), (rate[axis] ?? 0) * sign * Q.DEG2RAD);
          rotation = Q.multiply(rotation,
            Q.prepareAxisAngle(direction)((neutral - (joint?.[axis] ?? neutral)) * sign));
        }
      }
      result[Index[bone]] = { linear, angular };
    }
    return result;
  };
}
