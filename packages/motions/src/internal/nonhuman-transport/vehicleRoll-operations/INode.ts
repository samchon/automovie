import type { IVehicleRollGridInput } from "./IVehicleRollGridInput";

/** A trajectory state at a quadrature node, with the node's weight. */
export interface INode {
  readonly state: IVehicleRollGridInput;
  readonly weight: number;
}
