import type { IRouteBreach } from "./IRouteBreach";
import type { IRouteStand } from "./IRouteStand";

/** The solids of a scene around one body. */
export interface IRouteRoom {
  /**
   * Distance to the nearest solid that stands in the way, metres, negative
   * inside, and at most `within`. A solid under the body, and one that it steps
   * over, stand in no way.
   */
  read(stand: IRouteStand, within: number): number;

  /**
   * What the body misses between the nearest solid and the one opposite, or null
   * where it has its clearance.
   */
  miss(stand: IRouteStand, clearance: number): IRouteBreach | null;
}
