import type { IAutoMovieConstraintError } from "../validation/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "./IAutoMovieResult";
import type { IAutoMovieRootSearchBracket } from "./IAutoMovieRootSearchBracket";
import type { IAutoMovieRootSearchEvaluation } from "./IAutoMovieRootSearchEvaluation";
import type { IAutoMovieRootSearchLimit } from "./IAutoMovieRootSearchLimit";

/**
 * Outcome of a bracketed root search whose function may fail to evaluate.
 *
 * A function that returns `null` at an argument has no reading there, and the
 * search stops at once instead of carrying an unreadable value into its next
 * chord. A search whose function cannot fail keeps its plain numeric return.
 */
export type IAutoMovieRootSearch =
  | IAutoMovieRootSearch.ISuccess
  | IAutoMovieResult.IFailure<IAutoMovieRootSearch.IFailureValue, IAutoMovieConstraintError>;

/** Checked root and search progress when it could not be found. */
export namespace IAutoMovieRootSearch {
  /** Root argument in the bracket's own unit. */
  export type ISuccess = IAutoMovieResult.ISuccess<number, IAutoMovieConstraintError>;

  /** The cause and retained search progress. */
  export type IFailureValue =
    | IAutoMovieRootSearchBracket
    | IAutoMovieRootSearchEvaluation
    | IAutoMovieRootSearchLimit;

  /** Outcome of a search that throws when its ends share one sign. */
  export type ILimitedResult =
    | ISuccess
    | IAutoMovieResult.IFailure<
        IAutoMovieRootSearchEvaluation | IAutoMovieRootSearchLimit,
        IAutoMovieConstraintError
      >;
}
