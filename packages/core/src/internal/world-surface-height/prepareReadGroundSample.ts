import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { prepareSurfaceGroundSample } from "../surface-ground/prepareSurfaceGroundSample";
import { prepareSurfaceContainsPoint } from "./prepareSurfaceContainsPoint";

/** A hit supplies height and normal from the same selected surface, as in
 * Godot's RayCast3D hit record (scene/3d/physics/ray_cast_3d.cpp). */
export function prepareReadGroundSample(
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
      sample: prepareSurfaceGroundSample(surface),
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
