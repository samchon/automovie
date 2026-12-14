import type { IConnectorSpan } from "./IConnectorSpan";
import type { IRouteNode } from "./IRouteNode";

/** One span of a connector between its selected stops. */
export interface IRouteConnectorLeg {
  type: "connector";
  from: IRouteNode;
  to: IRouteNode;
  span: IConnectorSpan;
}
