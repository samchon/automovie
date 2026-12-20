import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalTrack } from "../human-goals/IGoalTrack";

export interface IDressingPlan {
  readonly arms: readonly IGoalTrack[];
  readonly consumed: ReadonlySet<IHumanAction.Part>;
  readonly custody: readonly Reader.ICustody[];
  readonly contacts: readonly Reader.IContact[];
}
