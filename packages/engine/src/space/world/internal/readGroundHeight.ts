import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { prepareSurfaceGroundSample } from "../../internal/readSurfaceGround";
import { AutoMovieEngineWorld } from "../../AutoMovieEngineWorld";

/*
 * Prepare the height of the selected world terrain, null for absent support.
 */
export function prepareReadGroundHeight(
  surfaces: readonly IAutoMovieWorldSurface[],
): (point: IAutoMovieGroundQueryPoint) => number | null {
  const selected: (point: IAutoMovieGroundQueryPoint) => number =
    AutoMovieEngineWorld.prepareGroundSurfaceIndex(surfaces);
  const heights: ((point: IAutoMovieGroundQueryPoint) => number)[] =
    surfaces.map(AutoMovieEngineWorld.prepareSurfaceHeight);
  return (point: IAutoMovieGroundQueryPoint): number | null =>
    heights[selected(point)]?.(point) ?? null;
}

export namespace prepareReadGroundHeight {
  /* A hit supplies height and normal from the same selected surface, as in
   * Godot's RayCast3D hit record (scene/3d/physics/ray_cast_3d.cpp). */
  export function prepareSample(
    surfaces: readonly IAutoMovieWorldSurface[],
  ): (point: IAutoMovieGroundQueryPoint) => IAutoMovieWorldGroundSample | null {
    const selected: (point: IAutoMovieGroundQueryPoint) => number =
      AutoMovieEngineWorld.prepareGroundSurfaceIndex(surfaces);
    const samples: ((x: number, z: number) => IAutoMovieWorldGroundSample)[] =
      surfaces.map(prepareSurfaceGroundSample);
    return (
      point: IAutoMovieGroundQueryPoint,
    ): IAutoMovieWorldGroundSample | null =>
      samples[selected(point)]?.(point.x, point.z) ?? null;
  }
}
