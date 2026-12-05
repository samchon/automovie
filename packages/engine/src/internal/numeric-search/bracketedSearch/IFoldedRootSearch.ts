import {
  type IAutoMovieRootSearchEvaluation,
  type IAutoMovieRootSearchLimit,
  type IAutoMovieRootSearchSuccess,
} from "@automovie/interface";

/** A root search's outcome and the value its readings carried. */
export interface IFoldedRootSearch<Carried> {
  search:
    | IAutoMovieRootSearchSuccess
    | IAutoMovieRootSearchEvaluation
    | IAutoMovieRootSearchLimit;
  carried: Carried;
}
