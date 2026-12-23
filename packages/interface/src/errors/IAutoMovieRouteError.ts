import type { IAutoMovieBuiltRouteCramped } from "./IAutoMovieBuiltRouteCramped";
import type { IAutoMovieBuiltRouteLowHeadroom } from "./IAutoMovieBuiltRouteLowHeadroom";
import type { IAutoMovieBuiltRouteOffFloor } from "./IAutoMovieBuiltRouteOffFloor";
import type { IAutoMovieBuiltRouteUnavailableEndpoint } from "./IAutoMovieBuiltRouteUnavailableEndpoint";
import type { IAutoMovieBuiltRouteUnreachable } from "./IAutoMovieBuiltRouteUnreachable";
import type { IAutoMovieNavigationRouteOffFloor } from "./IAutoMovieNavigationRouteOffFloor";
import type { IAutoMovieNavigationRouteUnreachable } from "./IAutoMovieNavigationRouteUnreachable";
import type { IAutoMovieNavigationWalkCrossingError } from "./IAutoMovieNavigationWalkCrossingError";
import type { IAutoMovieNavigationWalkStationaryError } from "./IAutoMovieNavigationWalkStationaryError";

/**
 * A finding that prevents the requested route or traversal.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export type IAutoMovieRouteError =
  | IAutoMovieBuiltRouteCramped
  | IAutoMovieBuiltRouteLowHeadroom
  | IAutoMovieBuiltRouteOffFloor
  | IAutoMovieBuiltRouteUnreachable
  | IAutoMovieBuiltRouteUnavailableEndpoint
  | IAutoMovieNavigationRouteOffFloor
  | IAutoMovieNavigationRouteUnreachable
  | IAutoMovieNavigationWalkCrossingError
  | IAutoMovieNavigationWalkStationaryError;
