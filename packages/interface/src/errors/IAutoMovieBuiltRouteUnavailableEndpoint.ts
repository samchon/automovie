import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * An endpoint lies on a surface that has not become available.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteUnavailableEndpoint extends IAutoMovieErrorBase<
  "route",
  "unavailable"
> {
  /** Affected endpoint. */
  end: "from" | "to";
  /** Space in which the endpoint was given. */
  space: string;
  /** Earliest available surface holding the endpoint. */
  surface: string;
  /** Shot-local second at which the surface becomes available. */
  availableFrom: number;
}
