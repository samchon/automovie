import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { HORSE_BODY } from "../../../internal/quadruped-anatomy/HORSE_BODY";
import { MULE_RECIPE_ARCHETYPE } from "../../../internal/quadruped-anatomy/MULE_RECIPE_ARCHETYPE";
import { MULE_RECIPE_MEASURES } from "../../../internal/quadruped-anatomy/MULE_RECIPE_MEASURES";
import { AutoMovieArchetypeEquid } from "../equid/AutoMovieArchetypeEquid";
import { declareEquidPart } from "../../../internal/animal-parts/declareEquidPart";

/** A mule of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypeMule {
  export const ARCHETYPE = MULE_RECIPE_ARCHETYPE;
  export type IParams = AutoMovieArchetypeEquid.IParams;

  /** Weighed bare cohorts. For equipped animals supply the complete mass. */
  export const MEASURES = MULE_RECIPE_MEASURES;
  export type Sex = keyof typeof MEASURES;

  /** Preserve the authored limb lengths, ears and total mass. */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeEquid.Affordance> {
    return AutoMovieArchetypeEquid.equid(ARCHETYPE, params, seed);
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    body: HORSE_BODY,
    ...MULE_RECIPE_MEASURES.female,
    saddleBehind: 0.45,
  } as const;

  /** What an author may state of a mule that is one part. */
  export type IPartParams = AutoMovieArchetypeEquid.IPartParams;

  /**
   * Declare a mule as one part, as `AutoMovieArchetypeEquid.part` does, at the sizes of
   * {@link REFERENCE} where its author states none. Its ears are then 0.24 m long, an
   * estimate.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareEquidPart({ earLength: 0.24, ...params }, REFERENCE);
  }
}
