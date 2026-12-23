import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieResolvedPart } from "./IAutoMovieResolvedPart";

/**
 * A stretch of time that has to be corrected, and what has to hold in it.
 *
 * Spans of one body never overlap. Outside all spans the base is played.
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

  /** The second at which most is missing. It is solved first. */
  readonly worst: number;

  /**
   * Seconds whose poses are solved, rising, with `worst` among them. The rest is
   * joined between them.
   */
  readonly seconds: Float64Array;

  /**
   * How often its unknowns were widened, 0 for the first and smallest set that
   * can mend it.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly rung: number;

  /** Operations of one solve, a whole number that depends on sizes alone. */
  readonly price: number;

  /** The roots and coordinates that may leave the base. */
  readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
}
