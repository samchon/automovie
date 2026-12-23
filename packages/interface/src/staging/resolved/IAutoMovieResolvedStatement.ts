import type { IAutoMovieCompilerLocation } from "../../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieStagingChoice } from "../choice/IAutoMovieStagingChoice";
import type { IAutoMovieStagingCycle } from "../cycle/IAutoMovieStagingCycle";
import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";
import type { AutoMovieStagingRank } from "../term/AutoMovieStagingRank";
import type { IAutoMovieResolvedCoordinateUse } from "./IAutoMovieResolvedCoordinateUse";
import type { IAutoMovieResolvedFrame } from "./IAutoMovieResolvedFrame";

/**
 * One occurrence of a statement with everything it names already found.
 *
 * Cycles are unrolled and symmetries applied. The declared statement keeps the
 * numbers that need no lookup.
 */
export interface IAutoMovieResolvedStatement {
  /** The occurrence. */
  readonly address: IAutoMovieStagingAddress;

  /** Where the author wrote it. */
  readonly location: IAutoMovieCompilerLocation;

  /** The statement after its symmetries. */
  readonly statement: Exclude<
    IAutoMovieStagingStatement,
    IAutoMovieStagingCycle | IAutoMovieStagingChoice
  >;

  /** Number of its first moment, -1 when it has none. */
  readonly from: number;

  /** Number of its last moment. For a single moment it equals `from`. */
  readonly to: number;

  /** Every frame that it names, in the order of its fields. */
  readonly frames: readonly IAutoMovieResolvedFrame[];

  /** Every moment that it names, in the order of its fields. */
  readonly moments: Int32Array;

  /** Every coordinate that it names, in the order of its fields. */
  readonly coordinates: readonly IAutoMovieResolvedCoordinateUse[];

  /** Its rank after the defaults, or `null` when it is no wish. */
  readonly rank: AutoMovieStagingRank | null;
}
