/** A root, or the last estimate when the step limit ran out. */
export interface IAutoMovieRootSearchSuccess {
  /** Discriminator of a produced root. */
  success: true;

  /** The root argument, in the bracket's own unit. */
  value: number;
}
