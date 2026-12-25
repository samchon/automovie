import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/** One reading of a staging, with what was decided so far. */
export interface ILegRead {
  /** The staging in numbers. Events that have not come and choices that are open stand in it. */
  readonly staging: IAutoMovieResolvedStaging;

  /** What each of its statements depends on. */
  readonly reads: IAutoMovieResolvedReads;
}
