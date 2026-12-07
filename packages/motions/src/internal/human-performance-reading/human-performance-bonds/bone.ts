import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A posed bone's frame.
 */
export function bone(posed: IAutoMovieResolvedBone): IAutoMovieRigidTransform {
  return { position: posed.worldPosition, rotation: posed.worldRotation };
}
