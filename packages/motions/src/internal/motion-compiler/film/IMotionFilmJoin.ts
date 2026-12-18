import type { IAutoMovieComposition } from "@automovie/interface";

/** Where a film is joined to a replacement and what follows. */
export interface IMotionFilmJoin {
  /** A film second strictly before the join. */
  readonly sourceTime: number;

  /** Number of complete outer sequence groups kept. */
  readonly retainedParts: number;

  /** The replacement composition. */
  readonly suffix: IAutoMovieComposition;
}
