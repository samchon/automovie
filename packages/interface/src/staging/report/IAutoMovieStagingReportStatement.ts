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

  /**
   * What the author left open and the compiler had to assume, although nothing that
   * was measured decides it.
   *
   * - `duration`: nobody wanted a duration, so the movement takes the least time that
   *   its limits allow.
   * - `costs`: the rig states no comfort for what a correction moved, so all turns
   *   cost the same.
   * - `pose`: its body has no base at that time, so what the wishes leave open takes
   *   the easiest values. Such a pose is possible, and nothing says that it is the one
   *   that such a body takes. A base states it.
   */
  readonly assumed: readonly ("duration" | "costs" | "pose")[];

  /** Greatest share of an addition that was taken away, or `null` for others. */
  readonly removed: number | null;
}
