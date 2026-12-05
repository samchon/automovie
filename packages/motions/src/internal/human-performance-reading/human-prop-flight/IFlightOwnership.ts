import type { IAutoMovieMotionPropLaunch } from "@automovie/interface";

/** Placed launch time and the earlier custody boundary, in film order. */
export interface IFlightOwnership {
  launch: number;
  published: IAutoMovieMotionPropLaunch;
  supersededAt?: number;
}
