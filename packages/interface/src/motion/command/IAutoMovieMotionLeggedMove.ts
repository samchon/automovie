/** Fit movement to the support of the current occurrence. */
export interface IAutoMovieMotionLeggedMove {
  /** The legged movement law. */
  readonly type: "leggedMove";

  /**
   * Earlier local legged timing slot.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly timing: number;

  /** Name of the entity and support binding. */
  readonly support: string;
}
