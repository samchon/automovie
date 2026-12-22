import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import type { IStanceLive } from "./IStanceLive";

/**
 * Prepare the velocity of a point that a bone carries while the joints move.
 *
 * Each ancestral rotation adds its angular velocity across the way from the joint
 * to the point, in world axes (Pinocchio b4a22836a550,
 * include/pinocchio/src/algorithm/frames.hxx:72-98, unittest/frames.cpp:153-180).
 * The clinical rotations come off from the last to the first in the rig's order.
 */
export function supportVelocity(rig: IRig): (
  carrier: AutoMovieHumanoidBone, point: IAutoMovieVector3, live: Pick<IStanceLive, "posture" | "bones" | "root" | "velocity">,
  rates: readonly IAutoMovieJointPose[],
) => IAutoMovieVector3 {
  const hierarchy: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieBone> = new Map(rig.skeleton!.bones.map((bone) => [bone.bone, bone]));
  return (carrier, point, { posture, bones, root, velocity: base }, rates): IAutoMovieVector3 => {
    const beside: IAutoMovieVector3 = V.subtract(point, root.position);
    let velocity: IAutoMovieVector3 = V.add(base ?? { x: 0, y: 0, z: 0 }, V.cross(posture.spin, beside));
    for (let bone: AutoMovieHumanoidBone | null = carrier; bone; ) {
      const item: IAutoMovieBone = hierarchy.get(bone)!;
      const rate: IAutoMovieJointPose | undefined = rates.find((joint) => joint.bone === bone);
      if (rate && (rate.flexion || rate.abduction || rate.twist)) {
        const joint: IAutoMovieJointPose = posture.joints.find((other) => other.bone === bone)!;
        const placed = bones[Index[bone]]!;
        const arm: IAutoMovieVector3 = V.subtract(beside, Q.rotateVector(root.rotation, placed.worldPosition));
        const axes = item.axes ?? AutoMovieGeometryHumanoidJointAxes[bone] ?? AutoMovieGeometryDefaultJointAxes;
        const basis = AutoMovieHumanoidRestFrame[bone];
        const order = axes.rotationOrder === "flexion-abduction-twist" ? ["twist", "abduction", "flexion"] as const
          : axes.twistPlacement === "distal" ? ["twist", "flexion", "abduction"] as const
          : ["flexion", "abduction", "twist"] as const;
        let rotation: IAutoMovieQuaternion = Q.multiply(root.rotation, placed.worldRotation);
        for (const axis of order) {
          const direction: IAutoMovieVector3 = V.normalize(axes[axis]);
          const sign: number = basis?.[axis]?.sign ?? 1;
          const neutral: number = basis?.[axis]?.neutral ?? 0;
          const omega: number = (rate[axis] ?? 0) * sign * Q.DEG2RAD;
          velocity = V.addScaled(velocity, V.cross(Q.rotateVector(rotation, direction), arm), omega);
          rotation = Q.multiply(rotation, Q.prepareAxisAngle(direction)((neutral - (joint[axis] ?? neutral)) * sign));
        }
      }
      bone = item.parent;
    }
    return velocity;
  };
}
