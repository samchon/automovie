import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareEquidPart } from "../../internal/templates/fauna/animal-parts/declareEquidPart";
import { HORSE_BODY } from "../../internal/templates/fauna/quadruped-anatomy/HORSE_BODY";
import { MULE_RECIPE_ARCHETYPE } from "../../internal/templates/fauna/quadruped-anatomy/MULE_RECIPE_ARCHETYPE";
import { MULE_RECIPE_MEASURES } from "../../internal/templates/fauna/quadruped-anatomy/MULE_RECIPE_MEASURES";
import { AutoMovieArchetypeEquid } from "../../internal/templates/fauna/support/AutoMovieArchetypeEquid";

/** A mule of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypeMule {
  export const ARCHETYPE = MULE_RECIPE_ARCHETYPE;
  export type IParams = AutoMovieArchetypeEquid.IParams;

  /** Weighed bare cohorts. For equipped animals supply the complete mass. */
  export const MEASURES = MULE_RECIPE_MEASURES;
  export type Sex = keyof typeof MEASURES;

  /** Preserve the authored limb lengths, ears and total mass. */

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
    return declareEquidPart({ ...params, earLength: params?.earLength ?? 0.24 }, REFERENCE);
  }
}
