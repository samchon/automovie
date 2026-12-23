import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";
import type { IAutoMovieStagingOpponentLimit } from "../report/IAutoMovieStagingOpponentLimit";
import type { IAutoMovieStagingCurve } from "../term/IAutoMovieStagingCurve";
import type { AutoMovieResolvedNumbers } from "./AutoMovieResolvedNumbers";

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

  /**
   * Seconds that are wanted, or `null` for the least. A curve is read at the
   * second of `from`.
   */
  readonly prefers: number | AutoMovieResolvedNumbers<IAutoMovieStagingCurve> | null;

  /** The statement that asks for it, or `null` when a limit of a rig does. */
  readonly statement: IAutoMovieStagingAddress | null;

  /** The limit of a rig that asks for it, or `null` when a statement does. */
  readonly limit: IAutoMovieStagingOpponentLimit | null;
}
