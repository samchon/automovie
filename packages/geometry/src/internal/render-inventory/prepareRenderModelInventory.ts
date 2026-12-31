import type { IAutoMovieModel, IAutoMovieRenderModelCost } from "@automovie/interface";

import { measureModelLocalBounds } from "./measureModelLocalBounds";
import { listRepeatedParts } from "./listRepeatedParts";
import { measureRenderParts } from "./measureRenderParts";
import { realizeRenderParts } from "./realizeRenderParts";

/** Realize each distinct source once for costs, bounds and unchanged tier parts. */
export function prepareRenderModelInventory(model: IAutoMovieModel) {
  const repeats: Int32Array = listRepeatedParts(model);
  const parts = realizeRenderParts(model, repeats);
  return {
    repeats,
    cost: measureRenderParts(model, null, repeats, parts),
    bounds: measureModelLocalBounds(model, parts),
    measureTier(candidate: IAutoMovieModel): IAutoMovieRenderModelCost {
      const copies: Int32Array = listRepeatedParts(candidate);
      const realized = realizeRenderParts(candidate, copies, { model, parts });
      return measureRenderParts(candidate, null, copies, realized);
    },
  };
}
