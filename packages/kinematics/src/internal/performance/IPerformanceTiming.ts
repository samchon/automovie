import type { IAutoMovieMotionInterval, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IPlacedTrack } from "./IPlacedTrack";

export interface IPerformanceTiming {
  readonly tracks: readonly IPlacedTrack[];
  readonly calls: readonly { index: number; ordinal: number; action: string }[];
  readonly interval: IAutoMovieMotionInterval;
  readonly performers: readonly string[];
  readonly actions: readonly Reader.IAction[];
  readonly cues: readonly Reader.ICue[];
  readonly events: readonly Reader.IEvent[];
  readonly interactions: readonly Reader.IInteraction[];
}
