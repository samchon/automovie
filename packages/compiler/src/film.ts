import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerResult,
  IAutoMovieFilmFrameClock,
  IAutoMovieFilmSequenceKey,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "./index";

/** Install film operations only for callers that request this entry. */
export declare namespace AutoMovieCompilerFilm {
  function from(source: AutoMovieCompiler.IEntry | AutoMovieCompiler.IPin): IQueries;

  interface IQueries {
    readonly clock: IAutoMovieFilmFrameClock;
    /** Resolve the edit clock without preparing display surfaces. */
    layout(key: IAutoMovieFilmSequenceKey): IAutoMovieCompilerResult<ILayout, AutoMovieFilmFindingKind>;
  }

  interface ILayout {
    readonly rate: IAutoMovieProductionFrameRate;
    /** Half-open output span in production seconds, starting at zero. */
    readonly duration: number;
    /** Entries remain distinct when the same shot is played twice. */
    readonly entries: readonly IEntry[];
  }

  interface IEntry {
    readonly entryId: string;
    /** Production seconds including transition handles. */
    readonly start: number;
    readonly end: number;
  }
}
