import type { IAutoMovieWorldSurface } from "@automovie/interface";

import { prepareGroundUnder } from "../surface-ground/prepareGroundUnder";
import { prepareSurfaceGround } from "../surface-ground/prepareSurfaceGround";
import { prepareSurfaceContainsPoint } from "./prepareSurfaceContainsPoint";

/** Prepare the ground under a point of the surfaces of a world. */
export function prepareWorldGround(
  surfaces: readonly IAutoMovieWorldSurface[],
): ReturnType<typeof prepareGroundUnder> {
  return prepareGroundUnder(
    surfaces.map((surface) => ({
      contains: prepareSurfaceContainsPoint(surface.polygon),
      height: prepareSurfaceGround(surface),
    })),
  );
}
