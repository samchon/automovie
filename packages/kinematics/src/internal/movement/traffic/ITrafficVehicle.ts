import type { IAutoMovieMotionSpacingDriven as Traffic } from "@automovie/interface";

export interface ITrafficVehicle {
  readonly source: Traffic.IVehicle;
  readonly lane: number;
  readonly route: readonly number[];
  readonly haste: number;
  readonly driver: Traffic.IDriver;
  readonly closing: number;
}
