import type { IAutoMovieVector3 } from "@automovie/interface";

export type IHumanoidSurfaceRayNormal = (
  point: IAutoMovieVector3,
  fallback: IAutoMovieVector3,
) => IAutoMovieVector3;
