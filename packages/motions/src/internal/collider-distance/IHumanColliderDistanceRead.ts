import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

type IDistance = (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  taper?: readonly [number, number],
  widest?: number,
) => IAutoMovieMotionHumanColliders.IDistance;

export type { IDistance as IHumanColliderDistanceRead };
