import type { IAutoMovieCompilerLocation } from "../../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieStagingAddress } from "./IAutoMovieStagingAddress";
import type { IAutoMovieStagingAnswer } from "./IAutoMovieStagingAnswer";

/** Everything that is known about one occurrence of a statement. */
export interface IAutoMovieStagingReportStatement {
  /** The statement with its pass. */
  readonly statement: IAutoMovieStagingAddress;

  /** Where the author wrote it. */
  readonly location: IAutoMovieCompilerLocation;

  /**
   * Its answers. Together they cover the time of the statement. An empty list
   * belongs to a statement that asks nothing.
   */
  readonly answers: readonly IAutoMovieStagingAnswer[];

  /**
   * Fields that no part of the compiler has read. A list with an entry makes
   * the statement incomplete, whatever its answers are.
   */
  readonly unread: readonly string[];

  /** Greatest share of an addition that was taken away, or `null` for others. */
  readonly removed: number | null;
}
