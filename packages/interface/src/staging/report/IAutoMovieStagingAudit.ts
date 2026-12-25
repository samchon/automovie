import type { IAutoMovieCompilerFinding } from "../../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieStagingReportLimit } from "./IAutoMovieStagingReportLimit";
import type { IAutoMovieStagingReportPair } from "./IAutoMovieStagingReportPair";
import type { IAutoMovieStagingReportStatement } from "./IAutoMovieStagingReportStatement";

/**
 * Whether everything that a film declares about its movement holds in what is played.
 *
 * It is read from the results of the compiled stagings, for bodies of every kind alike.
 */
export interface IAutoMovieStagingAudit {
  /** The tag. */
  readonly type: "staging-audit";

  /**
   * `failed` when an item failed. Otherwise `unverified` when an item is, and `passed`
   * only when every item passed.
   */
  readonly state: IAutoMovieStagingAudit.State;

  /**
   * What was judged, passed or not, in the order of the stagings. A wish is not judged,
   * because a miss of it is no fault.
   */
  readonly items: readonly IAutoMovieStagingAudit.IItem[];
}
export namespace IAutoMovieStagingAudit {
  /**
   * The state of one item or of the whole.
   *
   * - `passed`: it holds within the tolerance.
   * - `failed`: it is missed, or it cannot be read.
   * - `unverified`: nobody tested it, or the test ended without an answer.
   */
  export type State = "passed" | "failed" | "unverified";

  /** One thing that was judged. */
  export interface IItem {
    /** Id of the staging, or `null` where nothing of it could be drawn. */
    readonly staging: string | null;

    /** Its state. */
    readonly state: State;

    /** What was judged. */
    readonly judged: IJudged;
  }

  /**
   * What an item speaks of: a finding of the compilation, or an entry of its report. A
   * demand that is missed has both.
   */
  export type IJudged =
    | IJudgedAs<"finding", IAutoMovieCompilerFinding>
    | IJudgedAs<"statement", IAutoMovieStagingReportStatement>
    | IJudgedAs<"limit", IAutoMovieStagingReportLimit>
    | IJudgedAs<"pair", IAutoMovieStagingReportPair>;

  /** One kind of what is judged. */
  export interface IJudgedAs<Type extends string, Entry> {
    /** The variant. */
    readonly type: Type;

    /** The entry itself. */
    readonly entry: Entry;
  }
}
