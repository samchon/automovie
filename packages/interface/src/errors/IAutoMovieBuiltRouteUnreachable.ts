import type { IAutoMovieBuiltRoute } from "../architecture/IAutoMovieBuiltRoute";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * Both ends stand clear, but no clear route joins them.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteUnreachable extends IAutoMovieErrorBase<
  "route",
  "unreachable"
> {
  /** Ids of the spaces reached from the start, in code-unit order. */
  reached: string[];

  /**
   * What stops the route at the edge of the reached spaces, sorted by type
   * and then by id. Empty when nothing declared leads out of them.
   */
  blockers: IAutoMovieBuiltRoute.IBlocker[];
}
