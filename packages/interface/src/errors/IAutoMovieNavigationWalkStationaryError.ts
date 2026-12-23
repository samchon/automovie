import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * The route leaves no positive distance for the requested walk.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieNavigationWalkStationaryError extends IAutoMovieErrorBase<
  "route",
  "stationary"
> {
  readonly severity: "error";
  readonly path: "$input.path";
  readonly value: number;
}
