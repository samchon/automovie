import type { IAutoMovieStagingPredicateActive } from "./IAutoMovieStagingPredicateActive";
import type { IAutoMovieStagingPredicateAfter } from "./IAutoMovieStagingPredicateAfter";
import type { IAutoMovieStagingPredicateAll } from "./IAutoMovieStagingPredicateAll";
import type { IAutoMovieStagingPredicateAny } from "./IAutoMovieStagingPredicateAny";
import type { IAutoMovieStagingPredicateNot } from "./IAutoMovieStagingPredicateNot";
import type { IAutoMovieStagingPredicateTaken } from "./IAutoMovieStagingPredicateTaken";
import type { IAutoMovieStagingPredicateWithin } from "./IAutoMovieStagingPredicateWithin";

/** Something that is true, false or undecided at a moment. */
export type IAutoMovieStagingPredicate =
  | IAutoMovieStagingPredicateWithin
  | IAutoMovieStagingPredicateActive
  | IAutoMovieStagingPredicateAfter
  | IAutoMovieStagingPredicateTaken
  | IAutoMovieStagingPredicateAll
  | IAutoMovieStagingPredicateAny
  | IAutoMovieStagingPredicateNot;
