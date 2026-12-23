import type { IAutoMovieRigFactor } from "./IAutoMovieRigFactor";

/**
 * The greatest moment or force of a coordinate by direction, value and speed.
 *
 * At a value and a speed the limit is the number of the direction times the
 * factor of the value times the factor of the speed. An absent table counts
 * as 1.
 */
export interface IAutoMovieRigStrength {
  /**
   * Toward greater values, newton metres or newtons.
   *
   * @minimum 0
   */
  readonly raising: number;

  /**
   * Toward smaller values, newton metres or newtons.
   *
   * @minimum 0
   */
  readonly lowering: number;

  /** Factors over the coordinate's value. */
  readonly byValue?: readonly IAutoMovieRigFactor[];

  /**
   * Factors over the speed in the direction of the effort, per second. A
   * negative speed is braking: the effort works against the motion.
   */
  readonly bySpeed?: readonly IAutoMovieRigFactor[];

  /**
   * Greatest braking moment or force, which bounds what `bySpeed` gives at
   * negative speeds. Absent, `bySpeed` alone decides.
   *
   * @minimum 0
   */
  readonly braking?: number;
}
