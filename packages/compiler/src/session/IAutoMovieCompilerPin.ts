import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerStaging,
} from "@automovie/interface";

/**
 * Hold one source snapshot across a group of reads.
 *
 * Release after success, refusal or cancellation. Subsequent source or
 * database requests return a stale finding. Prepared readers and standalone
 * operations that need no database remain usable.
 */
export interface IAutoMovieCompilerPin {
  readonly model: IAutoMovieCompilerModel;
  readonly environment: IAutoMovieCompilerEnvironment;
  readonly motion: IAutoMovieCompilerMotion;
  readonly staging: IAutoMovieCompilerStaging;
  readonly film: IAutoMovieCompilerFilm;
  release(): void;
}
