import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanoidSurfaceRayExit } from "./IHumanoidSurfaceRayExit";
import { SURFACE_BOUNDARY } from "./SURFACE_BOUNDARY";

const dot = AutoMovieGeometryVector3.dot;
const subtract = AutoMovieGeometryVector3.subtract;

export function prepareHumanoidSurfaceSphereExit(
  centre: IAutoMovieVector3,
  radius: number,
): IHumanoidSurfaceRayExit {
  return (
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): number => {
    const oc: IAutoMovieVector3 = subtract(origin, centre);
    const b: number = dot(oc, direction);
    const disc: number =
      b * b - (dot(oc, oc) - radius * radius);
    return disc < -SURFACE_BOUNDARY * radius
      ? -Infinity
      : -b + Math.sqrt(Math.max(0, disc));
  };
}
