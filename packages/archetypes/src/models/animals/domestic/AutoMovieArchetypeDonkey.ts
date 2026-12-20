import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { DONKEY_ARCHETYPE } from "../../../internal/quadruped-anatomy/DONKEY_ARCHETYPE";
import { AutoMovieArchetypeEquine } from "../equine/AutoMovieArchetypeEquine";

/** Declare the measured animal with its own proportions and fitted equipment. */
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
