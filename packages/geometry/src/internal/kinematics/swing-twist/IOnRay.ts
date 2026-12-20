import type { IAutoMovieVector3 } from "@automovie/interface";

/** Read the direction at a swing in radians and an azimuth cosine and sine. */
export type IOnRay = (
  swingRadians: number,
  azimuthCosine: number,
  azimuthSine: number,
) => IAutoMovieVector3;
