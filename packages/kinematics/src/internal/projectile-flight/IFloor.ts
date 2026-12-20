import type {
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentGround,
  IAutoMovieResult,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

export interface IFloor {
  within(bound: IAutoMovieWorldBounds): IAutoMovieResult<
    readonly IAutoMovieEnvironmentCollisionShape[], IAutoMovieCompilerFinding, null
  >;
  at(point: IAutoMovieEnvironmentGround.IPoint): IAutoMovieResult<
    IAutoMovieEnvironmentGround | null, IAutoMovieCompilerFinding, null
  >;
}
