import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";
import type { IAutoMovieStagingOpponentLimit } from "../report/IAutoMovieStagingOpponentLimit";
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
   * second of `from`, a reach at the distance that is covered, and a way where the
   * declared movement has covered it since `from`.
   */
  readonly prefers:
    | number
    | IAutoMovieResolvedDuration.ICurve
    | IAutoMovieResolvedDuration.IReach
    | IAutoMovieResolvedDuration.IWay
    | null;

  /** The statement that asks for it, or `null` when a limit of a rig does. */
  readonly statement: IAutoMovieStagingAddress | null;

  /** The limit of a rig that asks for it, or `null` when a statement does. */
  readonly limit: IAutoMovieStagingOpponentLimit | null;
}
export namespace IAutoMovieResolvedDuration {
  /** Seconds that change over time, joined between the keys as a declared curve. */
  export interface ICurve {
    /** The variant. */
    readonly type: "curve";

    /**
     * The keys in the author's order.
     *
     * @minItems 1
     */
    readonly keys: readonly ICurve.IKey[];
  }
  export namespace ICurve {
    /** One given value. */
    export interface IKey {
      /** Number of the moment at which it is given. */
      readonly moment: number;

      /** Seconds that are wanted there. */
      readonly value: number;

      /** Their change per second, or `null` for the one that the keys beside it give. */
      readonly rate: number | null;
    }
  }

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

  /** The time in which a frame covers a way in its declared movement. */
  export interface IWay {
    /** The variant. */
    readonly type: "way";

    /** The frame whose origin moves. */
    readonly frame: IAutoMovieResolvedFrame;

    /** The frame in which the way is seen. */
    readonly in: IAutoMovieResolvedFrame;

    /** Metres of way. */
    readonly metres: number;
  }
}
