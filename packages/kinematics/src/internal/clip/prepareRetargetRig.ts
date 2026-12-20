import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryKinematicsJointRotation as Joint,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom, AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieHumanoidRigCharacterization,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieProfileBinding,
  IAutoMovieRestFrame,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IRetargetRig } from "./IRetargetRig";

export function prepareRetargetRig(
  skeleton: IAutoMovieSkeleton,
  binding?: IAutoMovieProfileBinding,
  axes?: IAutoMovieHumanoidRigCharacterization["jointAxes"],
  rest?: IAutoMovieHumanoidRigCharacterization["restFrames"],
): IRetargetRig | null {
  const description: IAutoMovieHumanoidRigCharacterization = {
    skeleton: skeleton.id, boneMap: {}, jointAxes: {}, restFrames: {}, height: 0,
  };
  const bind: Map<Bone, IAutoMovieRigidTransform> = new Map();
  const compose: Map<Bone, Joint.IComposer> = new Map();
  const angles: Map<Bone, ReturnType<typeof Joint.prepareDecomposeJointRotation>> = new Map();
  const excess: Map<Bone, ReturnType<typeof Rom.prepareJointRomOvershoot>> = new Map();
  const ordered: IAutoMovieBone[] = [];
  const remaining: Set<IAutoMovieBone> = new Set(skeleton.bones);
  const names: Set<string> = new Set();
  while (remaining.size) {
    const count: number = remaining.size;
    for (const item of remaining) {
      const { bone, parent } = item;
      if (parent !== null && !bind.has(parent)) continue;
      const name: string = binding?.boneMap[bone] ?? bone;
      if (bind.has(bone) || names.has(name)) return null;
      names.add(name);
      const local: IAutoMovieRigidTransform = { position: item.rest.translation, rotation: item.rest.rotation };
      bind.set(bone, parent === null ? local : Rigid.prepareCompose(bind.get(parent)!)(local));
      const axis: IAutoMovieJointAxes = item.axes ?? axes?.[bone] ??
        AutoMovieGeometryHumanoidJointAxes[bone] ?? AutoMovieGeometryDefaultJointAxes;
      if (K.validateClinicalJointAxesBasis(axis, bone).length) return null;
      const basis: IAutoMovieJointAxes = K.normalizeClinicalJointAxes(axis, bone);
      const frame: IAutoMovieRestFrame | undefined = rest?.[bone] ?? AutoMovieHumanoidRestFrame[bone];
      const constraint: IAutoMovieJointConstraint | null = item.constraint ?? AutoMovieHumanDefaultHumanoidRom[bone] ?? null;
      description.boneMap[bone] = name;
      description.jointAxes[bone] = basis;
      if (frame) description.restFrames[bone] = frame;
      compose.set(bone, Joint.prepareJointToQuaternionOnBasis(basis, frame));
      angles.set(bone, Joint.prepareDecomposeJointRotation(basis, frame, { bone, constraint }));
      excess.set(bone, Rom.prepareJointRomOvershoot(bone, constraint, constraint?.swingTwist ? {
        axes: basis, frame, swing: K.swingTwistBasisOf(basis),
        region: K.prepareSwingTwistRegion(constraint, { axes: basis, frame }),
      } : undefined));
      ordered.push(item);
      remaining.delete(item);
    }
    if (remaining.size === count) return null;
  }
  let floor: number = Infinity;
  let top: number = -Infinity;
  for (const transform of bind.values()) {
    floor = Math.min(floor, transform.position.y);
    top = Math.max(top, transform.position.y);
  }
  const hips: number | undefined = bind.get("hips")?.position.y;
  if (hips === undefined || !(top > floor)) return null;
  description.height = top - floor;
  function frames(pose: IAutoMoviePose): Map<Bone, IAutoMovieRigidTransform> {
    const output: Map<Bone, IAutoMovieRigidTransform> = new Map();
    const joints: Map<Bone, IAutoMovieJointPose> = new Map(pose.joints.map((joint) => [joint.bone, joint]));
    const root: IAutoMovieRigidTransform | null = pose.root ?
      { position: pose.root.translation, rotation: pose.root.rotation } : null;
    for (const item of ordered) {
      const { bone, parent } = item;
      const base: IAutoMovieRigidTransform | null = parent === null ? root : output.get(parent)!;
      const joint: IAutoMovieJointPose | undefined = joints.get(bone);
      const local: IAutoMovieRigidTransform = {
        position: item.rest.translation,
        rotation: joint ? Q.multiply(item.rest.rotation, compose.get(bone)!(joint)) : item.rest.rotation,
      };
      output.set(bone, base ? Rigid.prepareCompose(base)(local) : local);
    }
    return output;
  }
  return {
    description, floor, hips: hips - Math.min(0, floor), frames,
    joint: (bone, rotation) => ({ bone, ...angles.get(bone)!(rotation) }),
    excess: (joint) => excess.get(joint.bone)!(joint, compose.get(joint.bone)!(joint)),
  };
}
