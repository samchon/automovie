import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { authoredDraw } from "../device-parts/authoredDraw";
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
  const { location, id, ...fixed } = params;
  return declareLoadingTower(
    location,
    id,
    authoredDraw<Dimension>("loading tower", LOADING_TOWER_UNITS, fixed, seed, [
      {
        terms: { width: 1, thickness: -2, doorWidth: -1 },
        minimum: 0,
        reason: "The doorway opens between the side walls.",
      },
      {
        terms: { platformHeight: 1, boardingHeight: -1, thickness: -1 },
        minimum: 0,
        reason: "The platform lies over the boarding floor.",
      },
      {
        terms: { boardingHeight: 1, thickness: -1 },
        minimum: 0,
        reason: "The boarding floor lies above the ground.",
      },
      {
        terms: { depth: 0.5, wheelRadius: -2 },
        minimum: 0,
        reason: "The wheels of one side stand apart.",
      },
    ]),
  );
}
