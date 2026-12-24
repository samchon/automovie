/**
 * Members spread evenly along a route of the world. The route alone places them
 * in plan, and the anchor gives their height.
 */
export interface IAutoMoviePopulationLayoutAlongRoute {
  /** The members stand along a route. */
  kind: "along-route";

  /** Id of the route. */
  route: string;

  /**
   * Greatest seeded offset to either side of the route, metres.
   *
   * @minimum 0
   */
  lateralJitter: number;
}
