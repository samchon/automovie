import { locateSpan as internalLocateSpan } from "../internal/sorted-search/locateSpan";
import { searchSorted as internalSearchSorted } from "../internal/sorted-search/searchSorted";

/** Shared sorted search operations. */
export namespace AutoMovieGeometrySortedSearchOperations {
  export const locateSpan = internalLocateSpan;
  export const searchSorted = internalSearchSorted;
}
