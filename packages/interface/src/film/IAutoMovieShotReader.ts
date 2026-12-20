import type { IAutoMovieCompilerReader } from "../compiler";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { AutoMovieFilmFindingKind } from "./AutoMovieFilmFindingKind";
import type { IAutoMovieFilmView } from "./IAutoMovieFilmView";

/**
 * Read a retained shot by absolute film second.
 *
 * Each read resolves the camera and performance at the same instant.
 * Refuse times outside the half-open source interval.
 */
export interface IAutoMovieShotReader extends IAutoMovieCompilerReader<
  number,
  IAutoMovieResult<IAutoMovieFilmView, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null>
> {
  readonly type: "shot";
  readonly shotId: string;
  /** Absolute film seconds. The start is shot second zero. */
  readonly interval: IAutoMovieShotReader.IInterval;
}

export namespace IAutoMovieShotReader {
  /** Inclusive opening and exclusive closing instants. */
  export interface IInterval {
    readonly start: number;
    readonly end: number;
  }
}
