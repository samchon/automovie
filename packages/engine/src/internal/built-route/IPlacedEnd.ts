import type {
  IAutoMovieBuiltRouteCramped,
  IAutoMovieBuiltRouteLowHeadroom,
  IAutoMovieBuiltRouteOffFloor,
  IAutoMovieBuiltRouteUnavailable,
} from "@automovie/interface";

import type { IPlacedNode } from "./IPlacedNode";

/**
 * Where an end stands, or why it cannot.
 */
export type IPlacedEnd =
  | IPlacedNode
  | IAutoMovieBuiltRouteOffFloor
  | IAutoMovieBuiltRouteCramped
  | IAutoMovieBuiltRouteUnavailable
  | IAutoMovieBuiltRouteLowHeadroom;
