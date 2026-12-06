import type { IBuiltRouteFloor } from "../built-route-floor/IBuiltRouteFloor";

/** A prepared floor that opens at a known second. */
export interface ILaterFloor {
  floor: IBuiltRouteFloor;
  availableFrom: number;
}
