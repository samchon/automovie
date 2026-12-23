/**
 * The load an animal draws, which its body leans into.
 *
 * A pull moves load from the fore feet to the hind feet, and the body goes
 * forward to make up for part of it. The place of the centre of mass follows
 * from the moments of the body's weight, the pull at its height and the load
 * the fore feet bear. The gait keeps its footfalls.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export interface IAutoMovieMotionLeggedPull {
  /** The site the load bears on, such as the collar's point of draught. */
  readonly site: string;

  /**
   * Newtons along the draught.
   *
   * @exclusiveMinimum 0
   */
  readonly force: number;

  /**
   * Degrees the draught rises from the load to the site.
   *
   * @minimum 0
   * @exclusiveMaximum 90
   */
  readonly rise: number;

  /**
   * The load measured on the fore feet, from no pull to the greatest. A pull
   * beyond the last is not covered.
   *
   * @minItems 2
   */
  readonly bearing: readonly IAutoMovieMotionLeggedPull.IBearing[];

  /** The links lowered to bring the centre of mass forward, such as the neck. */
  readonly links: readonly string[];

  /** The film second it takes the load; the movement's first when absent. */
  readonly start?: number;

  /** The film second the load is off; the movement's last when absent. */
  readonly end?: number;
}

/** Parts of {@link IAutoMovieMotionLeggedPull}. */
export namespace IAutoMovieMotionLeggedPull {
  /** The load on the fore feet at one pull. */
  export interface IBearing {
    /**
     * The pull as a share of the body's weight.
     *
     * @minimum 0
     */
    readonly pull: number;

    /**
     * The share of the load on all feet that the fore feet bear.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly fore: number;
  }
}
