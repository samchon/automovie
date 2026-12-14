import type { IRouteConnectorLeg } from "./IRouteConnectorLeg";
import type { IRouteFloorLeg } from "./IRouteFloorLeg";

/**
 * The unsimplified geometry of one stretch.
 */
export type IRouteLeg = IRouteFloorLeg | IRouteConnectorLeg;
