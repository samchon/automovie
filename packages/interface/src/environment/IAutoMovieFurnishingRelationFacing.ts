/**
 * The piece turned to face an earlier piece across clear floor.
 *
 * The piece's heading is the target's plus 180 degrees. Its front box face
 * stands `distance` metres out from the target's front box face, and its box
 * is centred on the target's box along the target's local X, shifted by
 * `offset`. Its underside stands on the floor.
 */
export interface IAutoMovieFurnishingRelationFacing {
  /** Discriminator. */
  readonly kind: "facing";

  /** Role of the earlier piece this one faces. */
  readonly target: string;

  /**
   * Clear floor in metres between the target's front box face and this
   * piece's front box face, at least zero.
   *
   * @minimum 0
   */
  readonly distance: number;

  /**
   * Shift in metres along the target's local +X from the target's box centre.
   * The default is zero.
   */
  readonly offset?: number;
}
