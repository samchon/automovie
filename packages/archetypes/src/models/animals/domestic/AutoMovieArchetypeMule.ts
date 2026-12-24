import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { MULE_RECIPE_ARCHETYPE } from "../../../internal/quadruped-anatomy/MULE_RECIPE_ARCHETYPE";
import { MULE_RECIPE_MEASURES } from "../../../internal/quadruped-anatomy/MULE_RECIPE_MEASURES";
import { AutoMovieArchetypeEquine } from "../equine/AutoMovieArchetypeEquine";

/** A mule of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypeMule {
  export const ARCHETYPE = MULE_RECIPE_ARCHETYPE;
  export type IParams = AutoMovieArchetypeEquine.IParams;

  /** Weighed bare cohorts. For equipped animals supply the complete mass. */
  export const MEASURES = MULE_RECIPE_MEASURES;
  export type Sex = keyof typeof MEASURES;

  /** Preserve the authored limb lengths, ears and total mass. */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeEquine.Affordance> {
    return AutoMovieArchetypeEquine.equid(ARCHETYPE, params, seed);
  }
}
