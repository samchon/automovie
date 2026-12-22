import type { IAutoMovieMotionInterval, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISpokenLine } from "../human-speech/ISpokenLine";
import type { IEntityClock } from "../movement/IEntityClock";
import type { IInstantWait } from "./IInstantWait";
import type { IPlacedTrack } from "./IPlacedTrack";

export interface IPerformanceTiming {
  readonly humans?: readonly IHumanAction[];
  readonly entities?: readonly IPerformanceTiming.IEntity[];
  readonly tracks: readonly IPlacedTrack[];
  readonly calls: readonly { index: number; ordinal: number; action: string }[];

  /** Who takes a time from an instant. Absent: no placed instant can still move. */
  readonly waits?: readonly IInstantWait[];
  readonly interval: IAutoMovieMotionInterval;
  readonly performers: readonly string[];
  readonly actions: readonly Reader.IAction[];
  readonly cues: readonly Reader.ICue[];
  readonly events: readonly Reader.IEvent[];
  readonly interactions: readonly Reader.IInteraction[];

  /** The spoken lines in time order. Absent: nobody speaks. */
  readonly speech?:readonly ISpokenLine[];
}

export namespace IPerformanceTiming {
  export interface IEntity {
    readonly performer: string;
    readonly action: string;
    readonly clock: IEntityClock;
    readonly stop: number;
  }
}
