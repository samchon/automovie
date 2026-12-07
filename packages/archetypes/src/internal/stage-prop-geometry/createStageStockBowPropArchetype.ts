import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildStageBowConstruction } from "./buildStageBowConstruction";

import { buildCrossbow } from "../stage-mechanisms/buildCrossbow";

import { AutoMovieArchetypeStageStockBowProp } from "../../weapons/AutoMovieArchetypeStageStockBowProp";

/** Stock-mounted bow silhouette for screen staging. */
export function createStageStockBowPropArchetype(
  params: AutoMovieArchetypeStageStockBowProp.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageStockBowProp.Affordance,
  AutoMovieArchetypeStageStockBowProp.Dimension
> {
  return buildStageBowConstruction("crossbow", params, seed, buildCrossbow);
}
