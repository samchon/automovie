import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

export function trackTransform(bone: IAutoMovieResolvedBone): Frame {
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}
