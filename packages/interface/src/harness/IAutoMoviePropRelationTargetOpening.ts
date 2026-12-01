/**
 * A passage cut through a boundary, accepted by a `fill-opening` relation.
 *
 * Its anchor frame is the rest-pose world transform of the opening's filling
 * element, or `null` for an open cut with no fill.
 */
export interface IAutoMoviePropRelationTargetOpening {
  /** Selects an opening target. */
  kind: "opening";

  /** Id of exactly one built environment staged with the shot. */
  environment: string;

  /** Id of an entry in that environment's `openings` list. */
  opening: string;
}
