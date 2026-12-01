/**
 * Certify a separated instant before any new entry of the pair.
 *
 * The resolver checks that this instant lies after the initial query and
 * within the remaining search. It measures the actual gap at that instant and
 * requires a positive value.
 */
export interface IAutoMovieResolveContactEventsClearance {
  /** Selects a separation witness within the search span. */
  kind: "clearance";

  /** Certified second in the same clock as the search. */
  seconds: number;
}
