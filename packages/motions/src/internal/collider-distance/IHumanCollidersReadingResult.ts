import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IHumanCollidersReadingResult {
  segment: (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    taper?: readonly [number, number],
  ) => IAutoMovieMotionHumanColliders.IDistance;
  cast: (
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    reach: number,
  ) => IAutoMovieMotionHumanColliders.IHit | undefined;
}
