import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IPreparedGoals } from "../human-goals/IPreparedGoals";

export interface IPreparedTrace extends IPreparedGoals {
  readonly contacts: readonly Reader.IContact[];
}
