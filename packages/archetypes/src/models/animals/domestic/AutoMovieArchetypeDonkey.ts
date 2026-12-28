import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { DONKEY_ARCHETYPE } from "../../../internal/quadruped-anatomy/DONKEY_ARCHETYPE";
import { HORSE_BODY } from "../../../internal/quadruped-anatomy/HORSE_BODY";
import { AutoMovieArchetypeEquid } from "../equid/AutoMovieArchetypeEquid";
import { declareEquidPart } from "../../../internal/animal-parts/declareEquidPart";

/** A donkey of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypeDonkey {
  export const ARCHETYPE = DONKEY_ARCHETYPE;
  export type IParams = AutoMovieArchetypeEquid.IParams;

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
    withersHeight: 1.1262,
    girth: 1.212,
    mass: 151.4,
    saddleBehind: 0.45,
  } as const;

  /** What an author may state of a donkey that is one part. */
  export type IPartParams = AutoMovieArchetypeEquid.IPartParams;

  /**
   * Declare a donkey as one part, as `AutoMovieArchetypeEquid.part` does, at the sizes of
   * {@link REFERENCE} where its author states none. Its ears are then 0.28 m long, an
   * estimate.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareEquidPart({ earLength: 0.28, ...params }, REFERENCE);
  }
}
