import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * A stretch across one walkable surface.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteFloorLeg {
  /** Selects a floor stretch. */
  type: "floor";

  /** The logical space crossed. */
  space: string;

  /** The walkable surface id walked on. */
  surface: string;

  /** World waypoints of the stretch, its two ends included. */
  waypoints: IAutoMovieVector3[];
}
