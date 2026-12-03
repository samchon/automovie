/** The function had no reading at one argument the search asked for. */
export interface IAutoMovieRootSearchEvaluation {
  /** Discriminator of a refusal. */
  success: false;

  /** The refusal kind: the function returned null. */
  type: "evaluation";

  /** The argument at which the function had no reading. */
  at: number;
}
