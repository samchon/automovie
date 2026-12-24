import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

/** What every measure of one motion reads. */
export interface IMeasureContext {
  readonly staging: IAutoMovieResolvedStaging;
  readonly schedule: IAutoMovieResolvedSchedule;
  readonly motion: IAutoMovieStagedMotion;

  /** The curves of the motion as pieces of each body, one entry for each placement. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /**
   * The motion before its corrections, for frames that ask where a base alone would have
   * them. `null` when it is not known.
   */
  readonly laid: IAutoMovieStagedMotion | null;
}
