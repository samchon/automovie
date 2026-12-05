import type { AutoMovieEngineMotionTraffic as Traffic } from "../../../motion/AutoMovieEngineMotionTraffic";

export interface ITrafficVehicle {
  readonly source: Traffic.IVehicle;
  readonly lane: number;
  readonly route: readonly number[];
  readonly haste: number;
  readonly driver: Traffic.IDriver;
  readonly closing: number;
}
