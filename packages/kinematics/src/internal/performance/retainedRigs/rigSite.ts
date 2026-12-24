import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IRig } from "./IRig";

function isBone(name: string): name is Bone {
  return Object.hasOwn(Index, name);
}

const ANTERIOR = { x: 0, y: 0, z: 1 } as const;

export function rigSite(
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  name: string,
  compression?: number,
): Frame | undefined {
  const site = rig.sites.get(name);
  const bone = site
    ? bones[Index[site.bone]]
    : isBone(name)
      ? bones[Index[name]]
      : undefined;
  if (!bone) return undefined;
  if (!site)
    return { position: bone.worldPosition, rotation: bone.worldRotation };
  const local = site.frame;
  const rotation = Q.normalize(Q.multiply(bone.worldRotation, local.rotation));
  let position = V.add(
    bone.worldPosition,
    Q.rotateVector(bone.worldRotation, local.position),
  );
  if (name === "sternum" && compression) {
    const anterior = Q.rotateVector(bone.worldRotation, ANTERIOR);
    position = V.addScaled(position, anterior, -compression);
  }
  return { position, rotation };
}
