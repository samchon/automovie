import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { StageBowConstruction } from "./StageBowConstruction";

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
  return StageBowConstruction("crossbow", params, seed, buildCrossbow);
}
