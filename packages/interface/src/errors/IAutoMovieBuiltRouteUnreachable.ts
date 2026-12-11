import type { IAutoMovieRouteError } from "./IAutoMovieRouteError";
import type { IAutoMovieBuiltRoute } from "../architecture/IAutoMovieBuiltRoute";

/** Both ends stand clear, but no clear route joins them. */
export interface IAutoMovieBuiltRouteUnreachable extends IAutoMovieRouteError {
  /** Selects the unreachable refusal. */
  readonly kind: "unreachable";

  /** Ids of the spaces reached from the start, in code-unit order. */
  reached: string[];

  /**
   * What stops the route at the edge of the reached spaces, sorted by type
   * and then by id. Empty when nothing declared leads out of them.
   */
  blockers: IAutoMovieBuiltRoute.IBlocker[];
}
