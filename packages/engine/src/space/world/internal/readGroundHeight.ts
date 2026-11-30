import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { surfaceHeightAt } from "../../internal/surfaceHeightAt";
import { readSurfaceHeight } from "./readSurfaceHeight";
import { selectGroundSurface } from "./selectGroundSurface";

/*
 * Read the selected world terrain height, retaining null for absent support.
 */
export function readGroundHeight(
  surfaces: readonly IAutoMovieWorldSurface[],
  point: IAutoMovieGroundQueryPoint,
): number | null {
  const surface: IAutoMovieWorldSurface | null = selectGroundSurface(
    surfaces,
    point,
  );
  return surface === null ? null : readSurfaceHeight(surface, point);
}

/* A hit supplies both values from the same selected surface, as in Godot's
 * RayCast3D hit record (scene/3d/physics/ray_cast_3d.cpp). */
export function readGroundSample(
  surfaces: readonly IAutoMovieWorldSurface[],
  point: IAutoMovieGroundQueryPoint,
): IAutoMovieWorldGroundSample | null {
  const surface: IAutoMovieWorldSurface | null = selectGroundSurface(
    surfaces,
    point,
  );
  return surface === null
    ? null
    : surfaceHeightAt(surface, point.x, point.z, true);
}
