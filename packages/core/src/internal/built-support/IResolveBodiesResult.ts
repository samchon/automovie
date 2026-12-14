import type { IAutoMovieBuiltPlacementBodyLocator } from "@automovie/interface";

import type { IResolvedBody } from "./IResolvedBody";

export interface IResolveBodiesResult {
  resolved: IResolvedBody[];
  unresolved: IAutoMovieBuiltPlacementBodyLocator[];
}
