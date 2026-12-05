import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * M R M keeps quaternion X/W and negates Y/Z, without changing normalization.
 */
export function humanColliderPlacementMirrorTurn(
  rotation: IAutoMovieRigidTransform["rotation"],
): IAutoMovieRigidTransform["rotation"] {
  return { x: rotation.x, y: -rotation.y, z: -rotation.z, w: rotation.w };
}
