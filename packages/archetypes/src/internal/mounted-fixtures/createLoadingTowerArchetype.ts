import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { LOADING_TOWER_UNITS } from "./LOADING_TOWER_UNITS";
import { declareLoadingTower } from "./declareLoadingTower";

type Dimension = AutoMovieArchetypeLoadingTower.Dimension;

const positiveLimit = (
  unit: "m" | "kg",
  source: string,
  minimum: number = 0,
): IAutoMovieModelLimit<Dimension> => ({
  minimum,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

/** Declare a fictional timber loading tower. */
export function createLoadingTowerArchetype(
  params: AutoMovieArchetypeLoadingTower.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLoadingTower.Affordance,
  Dimension
> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.width !== undefined) fixed.width = params.width;
  if (params.depth !== undefined) fixed.depth = params.depth;
  if (params.platformHeight !== undefined)
    fixed.platformHeight = params.platformHeight;
  if (params.gangwayDepth !== undefined)
    fixed.gangwayDepth = params.gangwayDepth;
  if (params.mass !== undefined) fixed.mass = params.mass;
  return declareLoadingTower(params.location, params.id, {
    family: "loading tower",
    units: LOADING_TOWER_UNITS,
    seed,
    fixed,
    limits: {
      width: positiveLimit("m", "Author-supplied loading tower width", 0.24),
      depth: positiveLimit("m", "Author-supplied loading tower depth"),
      platformHeight: positiveLimit(
        "m",
        "Author-supplied loading tower platform height above boarding",
        0.35,
      ),
      gangwayDepth: positiveLimit(
        "m",
        "Author-supplied loading tower gangway depth",
      ),
      mass: positiveLimit("kg", "Author-supplied loading tower mass"),
    },
  });
}
