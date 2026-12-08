import type { IPreparedVehicleRollDistance } from "./IPreparedVehicleRollDistance";
import type { IVehicleRollSample } from "./IVehicleRollSample";

export interface IPreparedVehicleBeltRolls {
  readonly covered: readonly [IPreparedVehicleRollDistance, IPreparedVehicleRollDistance];
  rollAtSample(sample: IVehicleRollSample): readonly [number, number];
}
