import type { IAutoMovieVector3, IAutoMovieMotionPropLaunch } from "@automovie/interface";

export interface IPlannedAim {
  velocity: IAutoMovieVector3;
  aim?: NonNullable<IAutoMovieMotionPropLaunch["aim"]>;
  rebound?: IAutoMovieMotionPropLaunch.IRebound;
}
