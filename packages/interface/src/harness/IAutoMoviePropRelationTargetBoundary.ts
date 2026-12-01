/**
 * A separation between spaces, such as a wall, floor or ceiling, accepted by
 * an `against-boundary` relation.
 *
 * Its anchor frame is the rest-pose world transform of the first element that
 * realizes the boundary.
 */
export interface IAutoMoviePropRelationTargetBoundary {
  /** Selects a boundary target. */
  kind: "boundary";

  /** Id of exactly one built environment staged with the shot. */
  environment: string;

  /** Id of an entry in that environment's `boundaries` list. */
  boundary: string;
}
