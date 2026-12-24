import type { IAutoMovieCompilerLocation } from "../../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieStagingAddress } from "./IAutoMovieStagingAddress";
import type { IAutoMovieStagingAnswer } from "./IAutoMovieStagingAnswer";
import type { IAutoMovieStagingAssumed } from "./IAutoMovieStagingAssumed";

/** Everything that is known about one occurrence of a statement. */
export interface IAutoMovieStagingReportStatement {
  /** The statement with its pass. */
  readonly statement: IAutoMovieStagingAddress;

  /** Where the author wrote it. Absent for a declaration that states no position. */
  readonly location?: IAutoMovieCompilerLocation;

  /**
   * Stands at a goal or a condition that is a wish, so that a miss of it is no fault. Absent
   * for a demand and for everything that has to hold, such as a relation or a clearance.
   */
  readonly wish?: true;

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

  /**
   * What the author left open and the compiler had to assume, although nothing that
   * was measured decides it. Coordinates with one number stand in one entry.
   */
  readonly assumed: readonly IAutoMovieStagingAssumed[];

  /**
   * Greatest share of an addition that was taken away, or `null` for others and when `removed`
   * was not asked.
   */
  readonly removed: number | null;
}
