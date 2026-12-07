import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot, subtract } from "../vectors/vector3";
import type { IHumanoidSurfaceRayExit } from "./IHumanoidSurfaceRayExit";
import { SURFACE_BOUNDARY } from "./SURFACE_BOUNDARY";

export function prepareHumanoidSurfaceSphereExit(
  centre: IAutoMovieVector3,
  radius: number,
): IHumanoidSurfaceRayExit {
  return (
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): number => {
    const oc: IAutoMovieVector3 = subtract(
      origin,
      centre,
    );
    const b: number = dot(oc, direction);
    const disc: number =
      b * b - (dot(oc, oc) - radius * radius);
    return disc < -SURFACE_BOUNDARY * radius
      ? -Infinity
      : -b + Math.sqrt(Math.max(0, disc));
  };
}
