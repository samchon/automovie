import type { IAutoMovieMotionInterval, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IEntityClock } from "../movement/IEntityClock";
import type { IPlacedTrack } from "./IPlacedTrack";

export interface IPerformanceTiming {
  readonly humans?: readonly IHumanAction[];
  readonly entities?: readonly IPerformanceTiming.IEntity[];
  readonly tracks: readonly IPlacedTrack[];
  readonly calls: readonly { index: number; ordinal: number; action: string }[];
  readonly interval: IAutoMovieMotionInterval;
  readonly performers: readonly string[];
  readonly actions: readonly Reader.IAction[];
  readonly cues: readonly Reader.ICue[];
  readonly events: readonly Reader.IEvent[];
  readonly interactions: readonly Reader.IInteraction[];
}

export namespace IPerformanceTiming {
  export interface IEntity {
    readonly performer: string;
    readonly action: string;
    readonly clock: IEntityClock;
    readonly stop: number;
  }
}
