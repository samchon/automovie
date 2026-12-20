import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createEquidArchetype } from "../../../internal/equine-equipment/createEquidArchetype";
import { PONY_RECIPE_MEASURES } from "../../../internal/quadruped-anatomy/PONY_RECIPE_MEASURES";
import type { AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";

/** Use the individual animal’s proportions, mass and fitted tack. */
export namespace AutoMovieArchetypePony {
  export const ARCHETYPE = "pony";
  /** Brooks et al. cohort means. Mass and limb proportions remain independent. */
  export const MEASURES = PONY_RECIPE_MEASURES;
  export type Breed = keyof typeof MEASURES;
  export type IParams = AutoMovieArchetypeEquine.IParams;

  /** Declare the body and the equipment worn at rest. */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeEquine.Affordance> {
    return createEquidArchetype(ARCHETYPE, params, seed);
  }
}
