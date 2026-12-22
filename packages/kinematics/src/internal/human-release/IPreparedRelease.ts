import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPreparedGoals } from "../human-goals/IPreparedGoals";
import type { FittedReleases } from "../projectile-flight/FittedReleases";

export interface IPreparedRelease extends IPreparedGoals {
  /** Read what the solved arms give the props that they let go. */
  fitted(reader: Reader): IAutoMovieResult<FittedReleases, IAutoMovieCompilerFinding, null>;
}
