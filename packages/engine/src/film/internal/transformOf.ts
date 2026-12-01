import { IAutoMovieTransform } from "@automovie/interface";
import type { IAutoMovieMatrix4 } from "@automovie/interface";
import { AutoMovieEngineMatrix4 } from "../../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/*
 * Decompose a world matrix into a transform with a renormalized rotation.
 */
export function transformOf(matrix: number[]): IAutoMovieTransform {
  const world: IAutoMovieMatrix4.IDecomposeResult =
    AutoMovieEngineMatrix4.decompose(matrix);
  return {
    translation: world.position,
    rotation: AutoMovieEngineQuaternion.normalize(world.rotation),
    scale: world.scale,
  };
}
