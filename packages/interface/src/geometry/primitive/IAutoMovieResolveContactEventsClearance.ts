/**
 * Certify a separated instant before any new entry of the pair.
 *
 * The resolver checks that this instant lies after the initial query and
 * within the remaining search. It measures the actual gap at that instant and
 * requires a positive value.
 *
 * @todo Waits for the engine to find the first contact between any two moving
 *   shapes to a required accuracy. Then that contact and its material replace
 *   this rule.
 */
export interface IAutoMovieResolveContactEventsClearance {
  /** Selects a separation witness within the search span. */
  kind: "clearance";

  /** Certified second in the same clock as the search. */
  time: number;
}
