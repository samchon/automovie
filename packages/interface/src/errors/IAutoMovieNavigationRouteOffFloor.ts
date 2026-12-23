import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * A supplied endpoint lies off the prepared navigation mesh.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieNavigationRouteOffFloor extends IAutoMovieErrorBase<
  "route",
  "offFloor"
> {
  readonly end: "from" | "to";
  readonly value: IAutoMovieVector3;
}
