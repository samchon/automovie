import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * An ordinary walk reaches a crossing that requires a separate action.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieNavigationWalkCrossingError extends IAutoMovieErrorBase<
  "route",
  "crossing"
> {
  readonly severity: "error";
  readonly path: "$input.links";
  readonly value: string;
}
