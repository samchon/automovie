import type { AutoMovieCoreMotionTraffic as Traffic } from "../../../motion/AutoMovieCoreMotionTraffic";

export interface ITrafficSignal {
  readonly lane: number;
  readonly source: Traffic.ISignal;
}
