import type { IAutoMovieStagingPredicate } from "./IAutoMovieStagingPredicate";

/** A part is false. An undecided part stays undecided. */
export interface IAutoMovieStagingPredicateNot {
  /** The variant. */
  readonly type: "not";

  /** The part. */
  readonly of: IAutoMovieStagingPredicate;
}
