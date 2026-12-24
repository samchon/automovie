import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

export interface IView extends IAutoMovieCompilerRequest {
  readonly film: IAutoMovieCompilerFilm;
}
