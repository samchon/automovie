import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltOpening,
} from "@automovie/interface";

import type { IAppendCombinedStateDefectsOperationState } from "./IAppendCombinedStateDefectsOperationState";

export interface IAppendCombinedStateDefectsOperation {
  member: IAutoMovieBuiltOpening | IAutoMovieBuiltConnector;
  states: readonly IAppendCombinedStateDefectsOperationState[];
  current: string;
  path: string;
  affected: string[];
}
