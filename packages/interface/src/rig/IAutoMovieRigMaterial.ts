/**
 * How a surface of a rig answers a touch.
 *
 * A member that is absent is unknown. What needs it then takes nothing in its
 * place and refuses or reports the pair, whichever its contract says.
 */
export interface IAutoMovieRigMaterial {
  /**
   * Id among the materials of the rig. The same id in two rigs means the same
   * matter.
   */
  readonly id: string;

  /**
   * Coefficient of friction. A pair without a row in `pairs` has the mean of
   * both. It may exceed 1, as between rubber and stone.
   *
   * @minimum 0
   */
  readonly friction?: number;

  /**
   * Share of the closing speed with which it parts again. A pair without a row in
   * `pairs` has the mean of both.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly restitution?: number;

  /**
   * Metres by which it gives way for each newton. 0 is rigid.
   *
   * @minimum 0
   */
  readonly compliance?: number;

  /**
   * Depth by which it can give way at most, metres. Required with a
   * `compliance` above 0.
   *
   * @exclusiveMinimum 0
   */
  readonly maximumCompression?: number;

  /**
   * Seconds in which a compression runs out.
   *
   * @minimum 0
   */
  readonly damping?: number;

  /**
   * Metres by which the force that bears a rolling body lies ahead of its touch.
   * It slows the rolling. Absent, a body rolls on without loss.
   *
   * @minimum 0
   */
  readonly rolling?: number;

  /** Measured answers against another matter. They count before the mean. */
  readonly pairs?: readonly IAutoMovieRigMaterial.IPair[];
}
export namespace IAutoMovieRigMaterial {
  /**
   * The answer of one pair. One side states it. Two sides that state different
   * numbers are refused.
   */
  export interface IPair {
    /** Id of the other material, in this rig or in another one. */
    readonly with: string;

    /**
     * Coefficient of friction.
     *
     * @minimum 0
     */
    readonly friction?: number;

    /**
     * Share of the closing speed with which they part.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly restitution?: number;
  }
}
