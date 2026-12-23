import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * The prepared navigation mesh cannot reach the requested endpoint.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieNavigationRouteUnreachable extends IAutoMovieErrorBase<
  "route",
  "unreachable"
> {
  readonly end: "from" | "to";
  readonly value: IAutoMovieVector3;
}
