import type { IPreparedVehicleRoll } from "./IPreparedVehicleRoll";
import type { IPreparedVehicleRollDistance } from "./IPreparedVehicleRollDistance";

export interface IPreparedVehicleWheelRolls {
  readonly roll: IPreparedVehicleRoll;
  readonly covered: IPreparedVehicleRollDistance;
}
