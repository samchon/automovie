/** One axis on which something is chosen, and the options under which a row stands. */
export interface IAutoMovieChoiceCondition {
  readonly axis: string;

  /** One option, or a list of which any will do. An empty list is never met, and is told. */
  readonly option: string | readonly string[];
}
