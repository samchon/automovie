import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

export interface IServices {
  model(
    registry: IAutoMovieCompilerRegistry,
    human: ReturnType<IServices["human"]>,
  ): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModel;
  environment(registry: IAutoMovieCompilerRegistry): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerEnvironment;
  motion(registry: IAutoMovieCompilerRegistry): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerMotion;
  film(registry: IAutoMovieCompilerRegistry): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerFilm;
  human(registry: IAutoMovieCompilerRegistry):
    (request: IAutoMovieCompilerRequest) => Pick<IAutoMovieCompilerModel, "product" | "encodeSkin">;
}
