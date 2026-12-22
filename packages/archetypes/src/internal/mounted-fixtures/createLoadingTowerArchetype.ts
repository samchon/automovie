import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { LOADING_TOWER_BOARDING } from "./LOADING_TOWER_BOARDING";
import { LOADING_TOWER_THICKNESS } from "./LOADING_TOWER_THICKNESS";
import { LOADING_TOWER_UNITS } from "./LOADING_TOWER_UNITS";
import { declareLoadingTower } from "./declareLoadingTower";

type Dimension = AutoMovieArchetypeLoadingTower.Dimension;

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
      width: {
        ...authoredLimit("m", "Author-supplied loading tower width"),
        minimum: 2 * LOADING_TOWER_THICKNESS,
      },
      depth: authoredLimit("m", "Author-supplied loading tower depth"),
      platformHeight: {
        ...authoredLimit(
          "m",
          "Author-supplied loading tower platform height above boarding",
        ),
        minimum: LOADING_TOWER_BOARDING,
      },
      gangwayDepth: authoredLimit(
        "m",
        "Author-supplied loading tower gangway depth",
      ),
      mass: authoredLimit("kg", "Author-supplied loading tower mass"),
    },
  });
}
