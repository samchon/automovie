/**
 * Outcome of a bracketed root search whose function may fail to evaluate.
 *
 * A function that returns `null` at an argument has no reading there, and the
 * search stops at once instead of carrying an unreadable value into its next
 * chord. A search whose function cannot fail keeps its plain numeric return.
 */
export type IAutoMovieRootSearch =
  | IAutoMovieRootSearch.ISuccess
  | IAutoMovieRootSearch.IBracket
  | IAutoMovieRootSearch.IEvaluation;

/** The outcomes of {@link IAutoMovieRootSearch}. */
export namespace IAutoMovieRootSearch {
  /** A root, or the last estimate when the step limit ran out. */
  export interface ISuccess {
    /** Discriminator of a produced root. */
    success: true;

    /** The root argument, in the bracket's own unit. */
    value: number;
  }

  /** The bracket's two ends read values of the same sign. */
  export interface IBracket {
    /** Discriminator of a refusal. */
    success: false;

    /** The refusal kind: no sign change between the two ends. */
    type: "bracket";
  }

  /** The function had no reading at one argument the search asked for. */
  export interface IEvaluation {
    /** Discriminator of a refusal. */
    success: false;

    /** The refusal kind: the function returned null. */
    type: "evaluation";

    /** The argument at which the function had no reading. */
    at: number;
  }
}
