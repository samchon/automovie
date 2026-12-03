/**
 * A visible or grouping element of a built environment, accepted by
 * `attached` and `suspended` relations.
 *
 * Its anchor frame is the element's rest-pose world transform, so operating
 * states such as an open door are ignored.
 */
export interface IAutoMoviePropRelationTargetElement {
  /** Selects a building-element target. */
  kind: "element";

  /** Id of exactly one built environment staged with the shot. */
  environment: string;

  /** Id of an entry in that environment's `elements` list. */
  element: string;
}
