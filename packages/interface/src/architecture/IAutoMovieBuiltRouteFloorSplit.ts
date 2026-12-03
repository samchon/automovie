/**
 * A reached space whose floors fall apart at this radius: a stop or the goal
 * on its floors cannot be reached from where the route stands.
 */
export interface IAutoMovieBuiltRouteFloorSplit {
  /** Selects a split floor. */
  type: "floor-split";

  /** The space. */
  space: string;
}
