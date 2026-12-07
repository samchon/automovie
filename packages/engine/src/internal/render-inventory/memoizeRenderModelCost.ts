import type {
  IAutoMovieModel,
  IAutoMovieRenderModelCost,
} from "@automovie/interface";

import { measureRenderModel } from "./measureRenderModel";

/**
 * Read one model's cost through a caller-owned table keyed by model id.
 *
 * The table belongs to the caller's request and is passed explicitly. A later
 * citation at another tier replaces the row with one of no single tier; the
 * row an earlier call returned is never changed.
 */
export function memoizeRenderModelCost(
  model: IAutoMovieModel,
  cache: Map<string, IAutoMovieRenderModelCost>,
  tier: "hero" | "near" | "far" | null,
): IAutoMovieRenderModelCost {
  const cached: IAutoMovieRenderModelCost | undefined = cache.get(model.id);
  if (cached === undefined) {
    const cost: IAutoMovieRenderModelCost = measureRenderModel(model, tier);
    cache.set(model.id, cost);
    return cost;
  }
  if (cached.tier === tier) return cached;
  const mixed: IAutoMovieRenderModelCost = { ...cached, tier: null };
  cache.set(model.id, mixed);
  return mixed;
}
