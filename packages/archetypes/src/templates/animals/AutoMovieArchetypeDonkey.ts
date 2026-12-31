import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareEquidPart } from "../../internal/templates/fauna/animal-parts/declareEquidPart";
import { DONKEY_ARCHETYPE } from "../../internal/templates/fauna/quadruped-anatomy/DONKEY_ARCHETYPE";
import { HORSE_BODY } from "../../internal/templates/fauna/quadruped-anatomy/HORSE_BODY";
import { AutoMovieArchetypeEquid } from "../../internal/templates/fauna/support/AutoMovieArchetypeEquid";

/** A donkey of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypeDonkey {
  export const ARCHETYPE = DONKEY_ARCHETYPE;
  export type IParams = AutoMovieArchetypeEquid.IParams;

  /** Preserve the authored limb lengths, ears and total mass. */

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
    return declareEquidPart({ ...params, earLength: params?.earLength ?? 0.28 }, REFERENCE);
  }
}
