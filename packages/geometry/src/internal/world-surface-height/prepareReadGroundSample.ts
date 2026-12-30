import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { prepareWorldGround } from "./prepareWorldGround";

/** A hit supplies height and normal from the same selected surface, as in
 * Godot's RayCast3D hit record (scene/3d/physics/ray_cast_3d.cpp).
 *
 * @reference [Godot](https://github.com/godotengine/godot): the record of a hit
 */
export function prepareReadGroundSample(
  surfaces: readonly IAutoMovieWorldSurface[],
): (point: IAutoMovieGroundQueryPoint) => IAutoMovieWorldGroundSample | null {
  return prepareWorldGround(surfaces).sample;
}
