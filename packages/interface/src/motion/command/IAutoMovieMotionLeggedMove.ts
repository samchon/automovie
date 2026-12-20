/** Fit movement to the support of the current occurrence. */
export interface IAutoMovieMotionLeggedMove {
  /** The legged movement law. */
  readonly type: "leggedMove";

  /** Id of the earlier legged timing command. */
  readonly timing: string;

  /** Name of the entity and support binding. */
  readonly support: string;
}
