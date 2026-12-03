import type { IAutoMovieBuiltRoute } from "./IAutoMovieBuiltRoute";

/** A planned route. */
export interface IAutoMovieBuiltRouteSuccess {
  /** Selects a planned route. */
  success: true;

  /** The route. */
  value: IAutoMovieBuiltRoute.IRoute;
}
