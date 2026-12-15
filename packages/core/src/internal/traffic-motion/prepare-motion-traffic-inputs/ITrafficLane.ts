import type { AutoMovieCoreMotionTraffic as Traffic } from "../../../motion/schedule/AutoMovieCoreMotionTraffic";

export interface ITrafficLane {
  readonly source: Traffic.ILane;
  readonly left?: number;
  readonly right?: number;
  readonly next: readonly number[];
  readonly controls: number[];
}
