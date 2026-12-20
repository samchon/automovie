import type {
  IAutoMovieBody,
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResult,
} from "@automovie/interface";

export interface IFlightBody {
  readonly body: IAutoMovieBody | null;
  readonly sphere?: IAutoMovieMotionPropLaunch.ISphere;
  readonly friction?: (
    shape: IAutoMovieEnvironmentCollisionShape,
  ) => IAutoMovieResult<number, IAutoMovieCompilerFinding, null>;
}
