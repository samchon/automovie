import type {
  AutoMovieResolvedNumbers,
  AutoMovieStagingRank,
  IAutoMovieDirections,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

/** A frame that the engine wants somewhere at one second, for a statement of the author. */
export interface IAskedFrame {
  /** Number of the statement for which it is wanted. */
  readonly statement: number;

  /** The frame in which it is wanted. */
  readonly in: IAutoMovieResolvedFrame;

  /** The frame that shall be there. */
  readonly frame: IAutoMovieResolvedFrame;

  /** What is wanted in each direction. An absent one is held at 0. */
  readonly hold: AutoMovieResolvedNumbers<IAutoMovieDirections>;

  /** Its rank, or `null` for one that counts behind every wish. */
  readonly rank: AutoMovieStagingRank | null;
}
