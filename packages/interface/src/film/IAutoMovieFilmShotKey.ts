import type { IAutoMovieCompilerScope } from "../compiler";

/** One camera setup, independent of how often the edit plays it. */
export interface IAutoMovieFilmShotKey extends IAutoMovieCompilerScope {
  readonly shotId: string;
}
