import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";
import type { IAutoMovieStagingOpponentLimit } from "../report/IAutoMovieStagingOpponentLimit";

/** A bound between two moments. */
export interface IAutoMovieResolvedDuration {
  /** Number of the earlier moment. */
  readonly from: number;

  /** Number of the later moment. */
  readonly to: number;

  /** Least seconds, or negative infinity. */
  readonly least: number;

  /** Greatest seconds, or infinity. */
  readonly most: number;

  /** Seconds that are wanted, or `null` for the least. */
  readonly prefers: number | null;

  /** The statement that asks for it, or `null` when a limit of a rig does. */
  readonly statement: IAutoMovieStagingAddress | null;

  /** The limit of a rig that asks for it, or `null` when a statement does. */
  readonly limit: IAutoMovieStagingOpponentLimit | null;
}
