import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { HORSE_BODY } from "../../../internal/quadruped-anatomy/HORSE_BODY";
import { createEquidArchetype } from "../../../internal/tack/createEquidArchetype";
import type { AutoMovieArchetypeEquid } from "./AutoMovieArchetypeEquid";

/** A horse of its author's measures, bare or under tack. */
export namespace AutoMovieArchetypeHorse {
  export const ARCHETYPE = "horse";
  /** Coarse staging rig. Select it explicitly when individual anatomy is unnecessary. */
  export const BODY: AutoMovieArchetypeEquid.IBody["body"] = HORSE_BODY;

  export type IParams = AutoMovieArchetypeEquid.IParams;

  /** Declare the body and the equipment worn at rest. */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeEquid.Affordance> {
    return createEquidArchetype(ARCHETYPE, params, seed);
  }
}
