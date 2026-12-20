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
  readonly inertia?: () => IAutoMovieResult<number, IAutoMovieCompilerFinding, null>;
  readonly friction?: (
    shape: IAutoMovieEnvironmentCollisionShape,
  ) => IAutoMovieResult<number, IAutoMovieCompilerFinding, null>;
}
