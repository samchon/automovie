import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieResolvedPart } from "./IAutoMovieResolvedPart";

/**
 * A stretch of time that has to be corrected, and what has to hold in it.
 *
 * Spans that share an unknown never overlap. Outside all spans the base is played.
 */
export interface IAutoMovieResolvedSpan {
  /** Seconds of the correction with its growth and its fading. */
  readonly interval: IAutoMovieMotionInterval;

  /** Seconds in which something is not met without a correction. */
  readonly violated: IAutoMovieMotionInterval;

  /** Numbers of the violations that it answers. */
  readonly violations: Int32Array;

  /**
   * Numbers of the statements that have to hold in it: those that are violated
   * and those that hold already and could be lost by the correction.
   */
  readonly statements: Int32Array;

  /** The second at which most is missing. */
  readonly worst: number;

  /**
   * Seconds whose poses are solved, rising: the targets in it, both ends of each contact
   * and the bends of a declared way. Where the violated time holds none of them it is
   * `worst`. The rest is joined between them.
   */
  readonly seconds: Float64Array;

  /**
   * Seconds inside the interval at which something that is read in it bends more than one
   * cubic can follow, rising. A time that is still missed is divided there. Absent, there
   * are none.
   */
  readonly bends?: readonly IAutoMovieResolvedSpan.IBend[];

  /**
   * The roots and coordinates that may leave the base. They follow from what is declared
   * and from no solve, so a small edit of a target leaves them as they are.
   */
  readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
}
export namespace IAutoMovieResolvedSpan {
  /** A second at which a curve bends, with the greatest jumps of all curves that do. */
  export interface IBend {
    /** When. */
    readonly second: number;

    /** Jump of the rate, in tolerances of what bends for each second. */
    readonly rate: number;

    /** Jump of the acceleration, in the same tolerances for each second squared. */
    readonly acceleration: number;

    /** Magnitude of the change of the third derivative, in tolerances per second cubed. Absent when zero or unrecorded. */
    readonly jerk?: number;
  }
}
