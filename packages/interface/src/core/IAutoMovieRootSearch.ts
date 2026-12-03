import type { IAutoMovieRootSearchBracket } from "./IAutoMovieRootSearchBracket";
import type { IAutoMovieRootSearchEvaluation } from "./IAutoMovieRootSearchEvaluation";
import type { IAutoMovieRootSearchLimit } from "./IAutoMovieRootSearchLimit";
import type { IAutoMovieRootSearchSuccess } from "./IAutoMovieRootSearchSuccess";

/**
 * Outcome of a bracketed root search whose function may fail to evaluate.
 *
 * A function that returns `null` at an argument has no reading there, and the
 * search stops at once instead of carrying an unreadable value into its next
 * chord. A search whose function cannot fail keeps its plain numeric return.
 */
export type IAutoMovieRootSearch =
  | IAutoMovieRootSearchSuccess
  | IAutoMovieRootSearchBracket
  | IAutoMovieRootSearchEvaluation
  | IAutoMovieRootSearchLimit;
