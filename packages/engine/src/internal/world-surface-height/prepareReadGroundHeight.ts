import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { AutoMovieEngineWorld } from "../../space/AutoMovieEngineWorld";
import { readSurfaceGround } from "../surface-ground/prepareSurfaceGround";
import { prepareSurfaceContainsPoint } from "./prepareSurfaceContainsPoint";

/*
 * Prepare the height of the selected world terrain, null for absent support.
 */
export function prepareReadGroundHeight(
  surfaces: readonly IAutoMovieWorldSurface[],
): (point: IAutoMovieGroundQueryPoint) => number | null {
  const readers: readonly {
    contains: (point: IAutoMovieGroundQueryPoint) => boolean;
    height: (point: IAutoMovieGroundQueryPoint) => number;
  }[] = surfaces.map(
    (
      surface: IAutoMovieWorldSurface,
    ): {
      contains: (point: IAutoMovieGroundQueryPoint) => boolean;
      height: (point: IAutoMovieGroundQueryPoint) => number;
    } => ({
      contains: prepareSurfaceContainsPoint(surface.polygon),
      height: AutoMovieEngineWorld.prepareSurfaceHeight(surface),
    }),
  );
  return (point: IAutoMovieGroundQueryPoint): number | null =>
    readers
      .find(
        ({
          contains,
        }: {
          contains: (point: IAutoMovieGroundQueryPoint) => boolean;
        }): boolean => contains(point),
      )
      ?.height(point) ?? null;
}

export namespace prepareReadGroundHeight {
  /* A hit supplies height and normal from the same selected surface, as in
   * Godot's RayCast3D hit record (scene/3d/physics/ray_cast_3d.cpp). */
  export function prepareSample(
    surfaces: readonly IAutoMovieWorldSurface[],
  ): (point: IAutoMovieGroundQueryPoint) => IAutoMovieWorldGroundSample | null {
    const readers: readonly {
      contains: (point: IAutoMovieGroundQueryPoint) => boolean;
      sample: (x: number, z: number) => IAutoMovieWorldGroundSample;
    }[] = surfaces.map(
      (
        surface: IAutoMovieWorldSurface,
      ): {
        contains: (point: IAutoMovieGroundQueryPoint) => boolean;
        sample: (x: number, z: number) => IAutoMovieWorldGroundSample;
      } => ({
        contains: prepareSurfaceContainsPoint(surface.polygon),
        sample: readSurfaceGround.prepareSurfaceGroundSample(surface),
      }),
    );
    return (
      point: IAutoMovieGroundQueryPoint,
    ): IAutoMovieWorldGroundSample | null =>
      readers
        .find(
          ({
            contains,
          }: {
            contains: (point: IAutoMovieGroundQueryPoint) => boolean;
          }): boolean => contains(point),
        )
        ?.sample(point.x, point.z) ?? null;
  }
}
