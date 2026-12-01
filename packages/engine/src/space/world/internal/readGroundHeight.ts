import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { surfaceHeightAtSpace } from "../../internal/surfaceHeightAtSpace";
import { AutoMovieEngineWorld } from "../../AutoMovieEngineWorld";

/*
 * Read the selected world terrain height, retaining null for absent support.
 */
export function readGroundHeight(
  surfaces: readonly IAutoMovieWorldSurface[],
  point: IAutoMovieGroundQueryPoint,
): number | null {
  const surface: IAutoMovieWorldSurface | null = AutoMovieEngineWorld.groundSurface(
    surfaces,
    point,
  );
  return surface === null ? null : AutoMovieEngineWorld.surfaceHeight(surface, point);
}

export namespace readGroundHeight {
  /* A hit supplies height and normal from the same selected surface, as in
   * Godot's RayCast3D hit record (scene/3d/physics/ray_cast_3d.cpp). */
  export function sample(
    surfaces: readonly IAutoMovieWorldSurface[],
    point: IAutoMovieGroundQueryPoint,
  ): IAutoMovieWorldGroundSample | null {
    const surface: IAutoMovieWorldSurface | null = AutoMovieEngineWorld.groundSurface(
      surfaces,
      point,
    );
    return surface === null
      ? null
      : surfaceHeightAtSpace(surface, point.x, point.z, true);
  }
}
