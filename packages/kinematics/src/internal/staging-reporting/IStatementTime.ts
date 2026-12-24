import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/** A statement that happens, with its seconds. */
export interface IStatementTime {
  /** Its number in the staging. */
  readonly number: number;
  readonly resolved: IAutoMovieResolvedStatement;
  readonly interval: IAutoMovieMotionInterval;
}
