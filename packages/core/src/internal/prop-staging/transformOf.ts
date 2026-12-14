import {
  IAutoMovieTransform,
  type IAutoMovieMatrix4,
} from "@automovie/interface";

import { decompose } from "../matrix/matrix4";
import { normalize } from "../rotation/quaternion";

/**
 * Decompose a world matrix into a transform with a renormalized rotation.
 */
export function transformOf(matrix: number[]): IAutoMovieTransform {
  const world: IAutoMovieMatrix4.IDecomposeResult =
    decompose(matrix);
  return {
    translation: world.position,
    rotation: normalize(world.rotation),
    scale: world.scale,
  };
}
