import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

export type IHumanColliderDistanceRead = (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  taper?: readonly [number, number],
  widest?: number,
) => IAutoMovieMotionHumanColliders.IDistance;
