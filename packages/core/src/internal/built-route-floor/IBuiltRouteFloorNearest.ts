import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBuiltRouteFloorEdge } from "./IBuiltRouteFloorEdge";

/**
 * The nearest edge point to a plan point.
 */
export interface IBuiltRouteFloorNearest {
  point: IAutoMovieVector3;
  edge: IBuiltRouteFloorEdge;
  distance: number;
}
