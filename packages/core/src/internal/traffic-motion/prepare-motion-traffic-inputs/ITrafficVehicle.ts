import type { AutoMovieCoreMotionTraffic as Traffic } from "../../../motion/schedule/AutoMovieCoreMotionTraffic";

export interface ITrafficVehicle {
  readonly source: Traffic.IVehicle;
  readonly lane: number;
  readonly route: readonly number[];
  readonly haste: number;
  readonly driver: Traffic.IDriver;
  readonly closing: number;
}
