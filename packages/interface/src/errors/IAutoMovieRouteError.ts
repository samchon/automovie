import type { IAutoMovieBuiltRouteCramped } from "./IAutoMovieBuiltRouteCramped";
import type { IAutoMovieBuiltRouteLowHeadroom } from "./IAutoMovieBuiltRouteLowHeadroom";
import type { IAutoMovieBuiltRouteOffFloor } from "./IAutoMovieBuiltRouteOffFloor";
import type { IAutoMovieBuiltRouteUnavailableEndpoint } from "./IAutoMovieBuiltRouteUnavailableEndpoint";
import type { IAutoMovieBuiltRouteUnreachable } from "./IAutoMovieBuiltRouteUnreachable";
import type { IAutoMovieNavigationRouteOffFloor } from "./IAutoMovieNavigationRouteOffFloor";
import type { IAutoMovieNavigationRouteUnreachable } from "./IAutoMovieNavigationRouteUnreachable";

/** A finding that prevents a route from fitting or reaching its destination. */
export type IAutoMovieRouteError =
  | IAutoMovieBuiltRouteCramped
  | IAutoMovieBuiltRouteLowHeadroom
  | IAutoMovieBuiltRouteOffFloor
  | IAutoMovieBuiltRouteUnreachable
  | IAutoMovieBuiltRouteUnavailableEndpoint
  | IAutoMovieNavigationRouteOffFloor
  | IAutoMovieNavigationRouteUnreachable;
