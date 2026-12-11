/** The function had no reading at one argument the search asked for. */
export interface IAutoMovieRootSearchEvaluation {
  /** The refusal kind: the function returned null. */
  type: "evaluation";

  /** The argument at which the function had no reading. */
  at: number;
}
