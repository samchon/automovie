/**
 * Certify that this initially touching pair has no new entry in the search.
 *
 * @todo Waits for the engine to find the first contact between any two moving
 *   shapes to a required accuracy. Then that contact and its material replace
 *   this rule.
 */
export interface IAutoMovieResolveContactEventsNoEntry {
  /** Selects suppression for this pair during the rest of the search. */
  kind: "no-entry";
}
