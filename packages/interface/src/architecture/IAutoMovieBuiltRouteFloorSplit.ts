/**
 * A reached space whose floors fall apart at this radius: a stop or the goal
 * on its floors cannot be reached from where the route stands.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteFloorSplit {
  /** Selects a split floor. */
  type: "floor-split";

  /** The space. */
  space: string;
}
