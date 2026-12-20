import type { IAutoMovieMotionInterval, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

export interface IPerformanceTiming {
  readonly interval: IAutoMovieMotionInterval;
  readonly performers: readonly string[];
  readonly actions: readonly Reader.IAction[];
  readonly cues: readonly Reader.ICue[];
  readonly events: readonly Reader.IEvent[];
  readonly interactions: readonly Reader.IInteraction[];
}
