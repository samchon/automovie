import type { IRouteLeg } from "./IRouteLeg";
import type { IRouteNode } from "./IRouteNode";

/**
 * How the search reached a node.
 */
export interface IRouteStep {
  from: IRouteNode;
  leg: IRouteLeg;
}
