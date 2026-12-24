import type { IAutoMovieStagingAttitudeAlong } from "./IAutoMovieStagingAttitudeAlong";
import type { IAutoMovieStagingAttitudeFree } from "./IAutoMovieStagingAttitudeFree";
import type { IAutoMovieStagingAttitudeKeyed } from "./IAutoMovieStagingAttitudeKeyed";

/** The attitude of a frame on its way. */
export type IAutoMovieStagingAttitude =
  | IAutoMovieStagingAttitudeFree
  | IAutoMovieStagingAttitudeAlong
  | IAutoMovieStagingAttitudeKeyed;
