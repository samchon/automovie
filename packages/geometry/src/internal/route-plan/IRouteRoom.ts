import type { IRouteBreach } from "./IRouteBreach";
import type { IRouteStand } from "./IRouteStand";

/** The solids of a scene around one body. */
export interface IRouteRoom {
  /** Read the distances to the solids around a stand. */
  read(stand: IRouteStand, within: number): IRouteRoom.IReading;

  /**
   * What the body misses between the nearest solid and the one opposite, or null
   * where it has its clearance.
   */
  miss(stand: IRouteStand, clearance: number): IRouteBreach | null;
}
export namespace IRouteRoom {
  /** Distances in metres, negative inside, and each at most the asked one. */
  export interface IReading {
    /**
     * To the nearest solid that stands in the way. A solid under the body, and one
     * that it steps over, stand in no way.
     */
    readonly room: number;

    /**
     * To the nearest solid that may stand in the way of the body once it moves at
     * its height. It counts a slope that the body stands on as well.
     */
    readonly free: number;
  }
}
