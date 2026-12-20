import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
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
  const frame = { position: bone.worldPosition, rotation: bone.worldRotation };
  return site ? Rigid.prepareCompose(frame)(site.frame) : frame;
}
