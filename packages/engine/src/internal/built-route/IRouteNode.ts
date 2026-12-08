import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBuiltRouteFloor } from "../built-route-floor/IBuiltRouteFloor";
import type { IRouteStop } from "./IRouteStop";

/**
 * One searchable point: an end or a connector stop, standing clear on one
 * floor.
 */
export interface IRouteNode {
  key: string;
  floor: IBuiltRouteFloor;

  /**
   * The clear plan point, `y = 0`.
   */
  point: IAutoMovieVector3;

  /**
   * The connector stop it stands beside, or null for an end.
   */
  stop: IRouteStop | null;

  /**
   * Its place among all the nodes, and its group among those sharing its floor
   * and its connector, each -1 until the search gathers the nodes.
   */
  place: number;
  floorGroup: number;
  connectorGroup: number;
}
