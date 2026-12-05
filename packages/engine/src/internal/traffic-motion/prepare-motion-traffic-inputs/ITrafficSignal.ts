import type { AutoMovieEngineMotionTraffic as Traffic } from "../../../motion/AutoMovieEngineMotionTraffic";

export interface ITrafficSignal {
  readonly lane: number;
  readonly source: Traffic.ISignal;
}
