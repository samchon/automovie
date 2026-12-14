import type { IRouteNode } from "./IRouteNode";

/**
 * A heap entry of the between-space search.
 */
export interface IRouteEntry {
  node: IRouteNode;
  cost: number;
}
