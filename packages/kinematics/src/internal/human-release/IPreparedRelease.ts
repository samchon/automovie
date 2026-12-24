import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPreparedGoals } from "../human-goals/IPreparedGoals";

export interface IPreparedRelease extends IPreparedGoals {
  fitted(
    reader: Reader,
  ): IAutoMovieResult<ReadonlyMap<IHumanAction.Part, Vector>, IAutoMovieCompilerFinding, null>;
}
