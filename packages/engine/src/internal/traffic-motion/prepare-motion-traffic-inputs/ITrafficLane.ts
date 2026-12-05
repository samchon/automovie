import type { AutoMovieEngineMotionTraffic as Traffic } from "../../../motion/AutoMovieEngineMotionTraffic";

export interface ITrafficLane {
  readonly source: Traffic.ILane;
  readonly left?: number;
  readonly right?: number;
  readonly next: readonly number[];
  readonly controls: number[];
}
