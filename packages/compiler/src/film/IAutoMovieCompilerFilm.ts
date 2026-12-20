import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerResult,
  IAutoMovieFilmFrameClock,
  IAutoMovieFilmSequenceKey,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

/** Resolve the edit clock without preparing display surfaces. */
export interface IAutoMovieCompilerFilm {
  readonly clock: IAutoMovieFilmFrameClock;
  layout(key: IAutoMovieFilmSequenceKey): IAutoMovieCompilerResult<
    IAutoMovieCompilerFilm.ILayout,
    AutoMovieFilmFindingKind | "stale"
  >;
}

export declare namespace IAutoMovieCompilerFilm {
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
