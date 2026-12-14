import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBuiltRouteFloor } from "../built-route-floor/IBuiltRouteFloor";

/** One crossing of a prepared floor in horizontal coordinates. */
export interface IRouteFloorLeg {
  type: "floor";
  floor: IBuiltRouteFloor;

  /**
   * Plan points, ends included.
   */
  path: IAutoMovieVector3[];
}
