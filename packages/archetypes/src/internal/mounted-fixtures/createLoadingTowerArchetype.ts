import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { LOADING_TOWER_BANDS } from "./LOADING_TOWER_BANDS";
import { LOADING_TOWER_UNITS } from "./LOADING_TOWER_UNITS";
import { declareLoadingTower } from "./declareLoadingTower";

/** Draw and compile a fictional timber loading tower. */
export function createLoadingTowerArchetype(
  params: AutoMovieArchetypeLoadingTower.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLoadingTower.Affordance,
  AutoMovieArchetypeLoadingTower.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeLoadingTower.Dimension,
    object
  >({
    family: "loading tower",
    units: LOADING_TOWER_UNITS,
    seed,
    fixed: params,
    bands: LOADING_TOWER_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareLoadingTower(dimensions.value, params.id),
  );
}
