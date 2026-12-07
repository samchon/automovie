import type {
  IAutoMovieMotionPropLaunch,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A launch planned toward its target: release velocity, aim and rebound. */
export interface IPlannedAim {
  velocity: IAutoMovieVector3;
  aim?: NonNullable<IAutoMovieMotionPropLaunch["aim"]>;
  rebound?: IAutoMovieMotionPropLaunch.IRebound;
}
