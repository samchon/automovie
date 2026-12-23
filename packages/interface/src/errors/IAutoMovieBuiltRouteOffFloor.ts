import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * An end lies on no walkable surface of its space.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteOffFloor extends IAutoMovieErrorBase<
  "route",
  "offFloor"
> {
  /** Which end. */
  end: "from" | "to";

  /** The space the end was given in. */
  space: string;
}
