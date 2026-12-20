import { GOLDEN_SHARE as internalGOLDEN_SHARE } from "../internal/numeric-search/GOLDEN_SHARE";
import { MINIMUM_ARGUMENT_TOLERANCE as internalMINIMUM_ARGUMENT_TOLERANCE } from "../internal/numeric-search/MINIMUM_ARGUMENT_TOLERANCE";
import { searchBracketedCrossing as internalSearchBracketedCrossing } from "../internal/numeric-search/bracketedSearch/searchBracketedCrossing";

/** Shared numeric search operations. */
export namespace AutoMovieGeometryNumericSearchOperations {
  export const GOLDEN_SHARE = internalGOLDEN_SHARE;
  export const MINIMUM_ARGUMENT_TOLERANCE = internalMINIMUM_ARGUMENT_TOLERANCE;
  export const searchBracketedCrossing = internalSearchBracketedCrossing;
}
