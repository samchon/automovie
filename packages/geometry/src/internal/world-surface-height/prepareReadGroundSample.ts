import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { prepareSurfaceGroundSample } from "../surface-ground/prepareSurfaceGroundSample";
import { prepareWorldGround } from "./prepareWorldGround";

/** A hit supplies height and normal from the same selected surface, as in
 * Godot's RayCast3D hit record (scene/3d/physics/ray_cast_3d.cpp).
 *
 * @reference [Godot](https://github.com/godotengine/godot): the record of a hit
 */
export function prepareReadGroundSample(
  surfaces: readonly IAutoMovieWorldSurface[],
): (point: IAutoMovieGroundQueryPoint) => IAutoMovieWorldGroundSample | null {
  const under: ReturnType<typeof prepareWorldGround> = prepareWorldGround(
    surfaces,
  );
  const samples = surfaces.map(prepareSurfaceGroundSample);
  return (
    point: IAutoMovieGroundQueryPoint,
  ): IAutoMovieWorldGroundSample | null => {
    const hit = under(point);
    return hit && samples[hit.index]!(point.x, point.z);
  };
}
