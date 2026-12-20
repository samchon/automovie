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
    human: (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModel,
  ): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModel;
  environment(registry: IAutoMovieCompilerRegistry): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerEnvironment;
  motion(registry: IAutoMovieCompilerRegistry): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerMotion;
  film(registry: IAutoMovieCompilerRegistry): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerFilm;
  human(registry: IAutoMovieCompilerRegistry): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModel;
}
