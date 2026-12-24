import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

// Pinocchio b4a22836a550 include/pinocchio/src/algorithm/frames.hxx:72-98,
// unittest/frames.cpp:153-180. Each ancestral rotation contributes omega
// cross the joint-to-site vector in world axes. Remove the clinical rotations
// from distal to proximal in the reverse of the rig's composition order.
export function supportVelocity(rig: IRig) {
  const hierarchy = new Map(rig.skeleton!.bones.map((b) => [b.bone, b]));
  return function relative(
    carrier: Bone, position: Vector, frame: Frame, spin: Vector,
    bones: IAutoMovieResolvedBones, joints: readonly IAutoMovieJointPose[], rates: readonly IAutoMovieJointPose[],
  ): Vector {
    let velocity = V.cross(spin, V.subtract(position, frame.position));
    for (let bone: Bone | null = carrier; bone; ) {
      const item: IAutoMovieBone = hierarchy.get(bone)!;
      const rate = rates.find((j) => j.bone === bone);
      if (rate && (rate.flexion || rate.abduction || rate.twist)) {
        const joint = joints.find((j) => j.bone === bone)!;
        const placed = bones[Index[bone]]!;
        const local = Q.rotateVector(frame.rotation, placed.worldPosition);
        const arm = V.subtract(V.subtract(position, frame.position), local);
        const axes = item.axes ??
          AutoMovieGeometryHumanoidJointAxes[bone] ??
          AutoMovieGeometryDefaultJointAxes;
        const basis = AutoMovieHumanoidRestFrame[bone];
        const order = axes.rotationOrder === "flexion-abduction-twist"
          ? ["twist", "abduction", "flexion"] as const
          : axes.twistPlacement === "distal"
            ? ["twist", "flexion", "abduction"] as const
            : ["flexion", "abduction", "twist"] as const;
        let rotation = Q.multiply(frame.rotation, placed.worldRotation);
        for (const axis of order) {
          const direction = V.normalize(axes[axis]);
          const sign = basis?.[axis]?.sign ?? 1;
          const neutral = basis?.[axis]?.neutral ?? 0;
          const omega = (rate[axis] ?? 0) * sign * Q.DEG2RAD;
          velocity =
            V.addScaled(velocity, V.cross(Q.rotateVector(rotation, direction), arm), omega);
          rotation =
            Q.multiply(rotation, Q.prepareAxisAngle(direction)((neutral - (joint[axis] ?? neutral)) * sign));
        }
      }
      bone = item.parent;
    }
    return velocity;
  };
}
