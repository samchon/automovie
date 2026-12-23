import type { AutoMovieHumanModel } from "@automovie/human";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerStaging,
} from "@automovie/interface";

export interface IServices {
  model(
    registry: IAutoMovieCompilerRegistry,
    human: ReturnType<IServices["human"]>,
  ): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerModel;
  environment(registry: IAutoMovieCompilerRegistry): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerEnvironment;
  motion(registry: IAutoMovieCompilerRegistry): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerMotion;
  staging(registry: IAutoMovieCompilerRegistry): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerStaging;
  film(registry: IAutoMovieCompilerRegistry): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerFilm;
  readonly human: typeof AutoMovieHumanModel.install;
}
