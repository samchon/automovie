import type { IVehiclePark } from "../IVehiclePark";

/** A park's ends, length and correction, prepared. */
export interface IPark extends IVehiclePark {
  before: number;
  after: number;
  span: number;
}
