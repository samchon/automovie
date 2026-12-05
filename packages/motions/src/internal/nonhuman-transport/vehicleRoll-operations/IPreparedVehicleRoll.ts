import type { IVehicleRollSample } from "./IVehicleRollSample";

/** A prepared signed displacement. */
export interface IPreparedVehicleRoll {
  /** The roll at a time, metres; held before the start and after the end. */
  at(t: number): number;

  /** The roll from a sample read on the same grid, metres. */
  atSample(sample: IVehicleRollSample): number;

  /** The roll's rate at a time, metres per second; 0 outside the trajectory. */
  rate(t: number): number;
}
