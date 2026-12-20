import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createEquidArchetype } from "../../../internal/equine-equipment/createEquidArchetype";
import { HORSE_BODY } from "../../../internal/quadruped-anatomy/HORSE_BODY";
import type { AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";

/** Use the individual animal’s proportions, mass and fitted tack. */
export namespace AutoMovieArchetypeHorse {
  export const ARCHETYPE = "horse";
  /** Coarse staging rig. Select it explicitly when individual anatomy is unnecessary. */
  export const BODY: AutoMovieArchetypeEquine.IBody["body"] = HORSE_BODY;

  export type IParams = AutoMovieArchetypeEquine.IParams;

  /** Declare the body and the equipment worn at rest. */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeEquine.Affordance> {
    return createEquidArchetype(ARCHETYPE, params, seed);
  }
}
