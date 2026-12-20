import type { IAutoMovieResolvedBone, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

export function trackTransform(bone: IAutoMovieResolvedBone): Frame {
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}
