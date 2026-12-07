import { type IPreparedVehicleWheelRolls } from "../../vehicleRoll";

/**
 * A wheel's spin link and radius, its joint value for a roll, its signed roll
 * and the path it covers.
 */
export interface IRolling<
  Link extends string,
> extends IPreparedVehicleWheelRolls {
  spin: Link;
  radius: number;
  travel: (degrees: number) => number;
}
