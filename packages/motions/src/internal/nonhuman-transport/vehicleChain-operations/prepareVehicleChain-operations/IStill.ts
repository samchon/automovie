import type { IVehicleWindow } from "../../IVehicleWindow";

/** Pedalled roll held in a coast, and the wheel roll from which it resumes. */
export interface IStill extends IVehicleWindow {
  held: number;
  endRoll: number;
}
