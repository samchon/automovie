import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";
import type { IAutoMovieStagingOpponentLimit } from "../report/IAutoMovieStagingOpponentLimit";
import type { IAutoMovieStagingCurve } from "../term/IAutoMovieStagingCurve";
import type { AutoMovieResolvedNumbers } from "./AutoMovieResolvedNumbers";
import type { IAutoMovieResolvedFrame } from "./IAutoMovieResolvedFrame";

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
   * second of `from`, and a reach at the distance that is covered.
   */
  readonly prefers:
    | number
    | AutoMovieResolvedNumbers<IAutoMovieStagingCurve>
    | IAutoMovieResolvedDuration.IReach
    | null;

  /** The statement that asks for it, or `null` when a limit of a rig does. */
  readonly statement: IAutoMovieStagingAddress | null;

  /** The limit of a rig that asks for it, or `null` when a statement does. */
  readonly limit: IAutoMovieStagingOpponentLimit | null;
}
export namespace IAutoMovieResolvedDuration {
  /** `seconds` times `(distance now / distance)^power`. */
  export interface IReach {
    /** The variant. */
    readonly type: "reach";

    /** What covers the distance, at the earlier moment. */
    readonly frame: IAutoMovieResolvedFrame;

    /** Where it goes, at the later moment. */
    readonly to: IAutoMovieResolvedFrame;

    /** Metres in the measured case. */
    readonly distance: number;

    /** Seconds in the measured case. */
    readonly seconds: number;

    /** How the time grows with the distance. */
    readonly power: number;
  }
}
