import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { DONKEY_ARCHETYPE } from "../../../internal/quadruped-anatomy/DONKEY_ARCHETYPE";
import { AutoMovieArchetypeEquine } from "../equine/AutoMovieArchetypeEquine";

/** A donkey of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypeDonkey {
  export const ARCHETYPE = DONKEY_ARCHETYPE;
  export type IParams = AutoMovieArchetypeEquine.IParams;

  /** Preserve the authored limb lengths, ears and total mass. */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeEquine.Affordance> {
    return AutoMovieArchetypeEquine.equid(ARCHETYPE, params, seed);
  }
}
