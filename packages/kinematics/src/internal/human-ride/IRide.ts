import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { RideRoot } from "./RideRoot";

export interface IRide {
  readonly roots: ReadonlyMap<string, RideRoot>;
  readonly arms: readonly IGoalTrack[];
  readonly contacts: readonly Reader.IContact[];
  readonly consumed: ReadonlySet<IHumanAction.Part>;
}
