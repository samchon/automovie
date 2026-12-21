import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IRig } from "./IRig";

function isBone(name: string): name is Bone {
  return Object.hasOwn(Index, name);
}

export function rigSite(
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  name: string,
): Frame | undefined {
  const site = rig.sites.get(name);
  const bone = site ? bones[Index[site.bone]] : isBone(name) ? bones[Index[name]] : undefined;
  if (!bone) return undefined;
  if (!site) return { position: bone.worldPosition, rotation: bone.worldRotation };
  const local = site.frame;
  return {
    position: V.add(bone.worldPosition, Q.rotateVector(bone.worldRotation, local.position)),
    rotation: Q.normalize(Q.multiply(bone.worldRotation, local.rotation)),
  };
}
