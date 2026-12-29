import type { IAutoMovieEnvironmentModelSource, IAutoMoviePartSlot } from "@automovie/interface";

import { demandModel } from "./demandModel";

export function declareDemand({ model, demand }: {
  model: IAutoMovieEnvironmentModelSource;
  demand: IAutoMoviePartSlot.IDemand;
}): IAutoMovieEnvironmentModelSource {
  return demandModel(model, demand);
}
