import type { IAutoMovieRigFactor } from "./IAutoMovieRigFactor";

/**
 * The greatest moment or force of a coordinate by direction, value and speed.
 *
 * Each direction has its own tables, because what drives a coordinate one way is
 * seldom what drives it back.
 */
export interface IAutoMovieRigStrength {
  /** Toward greater values. */
  readonly raising: IAutoMovieRigStrength.IDirection;

  /** Toward smaller values. */
  readonly lowering: IAutoMovieRigStrength.IDirection;
}
export namespace IAutoMovieRigStrength {
  /**
   * What the coordinate can exert in one direction.
   *
   * At a value and a speed the limit is `most` times the factor of the value times
   * the factor of the speed. An absent table counts as 1.
   */
  export interface IDirection {
    /**
     * Newton metres or newtons where both factors are 1.
     *
     * @minimum 0
     */
    readonly most: number;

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
}
