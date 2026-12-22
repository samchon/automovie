import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalTrack } from "./IGoalTrack";

export interface IPreparedGoals {
  readonly contacts?: readonly Reader.IContact[];
  readonly arms: readonly IGoalTrack[];
  readonly consumed: ReadonlySet<IHumanAction.Part>;
}
