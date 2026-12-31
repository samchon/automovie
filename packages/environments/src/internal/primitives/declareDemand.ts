import type { IAutoMoviePartUse, IAutoMoviePartSlot } from "@automovie/interface";

import { demandModel } from "./demandModel";

export function declareDemand({ model, demand }: {
  model: IAutoMoviePartUse;
  demand: IAutoMoviePartSlot.IDemand;
}): IAutoMoviePartUse {
  return demandModel(model, demand);
}
